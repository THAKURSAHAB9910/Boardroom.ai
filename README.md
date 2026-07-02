# Boardroom AI – Multi-Agent Investment Committee

Boardroom AI is a production-quality, enterprise-grade AI Investment Research SaaS application. It models a virtual venture capital or investment bank committee of specialized AI executives (CFO, Chief Risk Officer, Market Analyst, Tech Analyst, News Analyst, and ESG Analyst) that deliberate on an investment opportunity, build consensus, and deliver a formal board resolution to **INVEST** or **PASS** on a target company.

Built for the **AI Product Development Engineer Internship** assignment at **Altuni AI Labs**.

---

## 🚀 Overview

Instead of a generic chatbot, Boardroom AI is designed with high-density data visualizations resembling a **Bloomberg Terminal**, sleek micro-animations inspired by **Linear**, and structured documentation systems inspired by **Notion**. 

### Key Features
* **Multi-Agent Deliberation**: 6 autonomous AI analyst nodes analyze target financial indicators, news coverage, market conditions, and technical patents.
* **Consensus Synthesis & Chairperson Resolution**: A dedicated consensus engine identifies board disagreements and conflicting evidence before passing reports to the Chairperson AI for the final verdict and legal-style boardroom resolution.
* **Server-Sent Events (SSE) Streaming**: Deliberations, logs, and votes stream to the client in real-time.
* **Interactive Dashboard Layout**: Sidebar past run loader, live progress terminal, boardroom seats visualizer, radar chart quantitative index, and meeting transcript panels.
* **Export PDF Report**: Client-side generation of a detailed, multi-page investment memorandum A4 PDF.
* **Historical Memory**: Auto-saves past investigations to a local database, permitting deletion and quick reloading.

---

## 🛠️ Tech Stack & Architecture

* **Framework**: Next.js (App Router, Tailwind CSS v4, TypeScript, React 19).
* **Multi-Agent Workflow**: LangGraph.js and LangChain.js.
* **Charting**: Recharts (Dynamic radar charts for agent stance scores).
* **PDF Exporter**: jsPDF.
* **External APIs**: Gemini API (default LLM), OpenAI API (alternative LLM), Yahoo Finance (live tickers & financials), Alpha Vantage (Solvency ratios & quarterly earnings), Tavily Search (web search index), NewsAPI (global news feed).
* **Robust Mocks/Fallbacks**: Fully autonomous mock/fallback generators are built into every external tool. **If keys or network connections are missing, the system synthesizes realistic data pipelines dynamically**, allowing a perfect preview experience.

---

## ⚙️ How to Run It

### 1. Clone & Install Dependencies
Navigate to the directory and run:
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` or `.env` file in the root directory:
```env
# Required for LLM (provide at least one)
GEMINI_API_KEY=your_gemini_api_key
# OR
OPENAI_API_KEY=your_openai_api_key

# Optional (If omitted, system uses automated fallbacks)
TAVILY_API_KEY=your_tavily_search_key
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
NEWS_API_KEY=your_news_api_key
```

### 3. Run CLI Test Script
To test the LangGraph workflow directly from your terminal:
```bash
npx tsx src/scripts/testWorkflow.ts Tesla
```

### 4. Run Locally
To spin up the web dashboard locally:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📊 How It Works: Multi-Agent Architecture

```mermaid
graph TD
    Start[User Inputs Company Name] --> ResearchNode[Research Agent collects data]
    ResearchNode --> ParallelBranch{Parallel Execution}
    ParallelBranch --> CFO[CFO AI]
    ParallelBranch --> CRO[Chief Risk Officer AI]
    ParallelBranch --> Market[Market Analyst AI]
    ParallelBranch --> Tech[Technology Analyst AI]
    ParallelBranch --> News[News Analyst AI]
    ParallelBranch --> ESG[ESG Analyst AI]
    CFO --> Consensus[Consensus Builder]
    CRO --> Consensus
    Market --> Consensus
    Tech --> Consensus
    News --> Consensus
    ESG --> Consensus
    Consensus --> Chairperson[Chairperson AI]
    Chairperson --> End[Final Decision: INVEST / PASS]
```

1. **Research Node**: Resolves the company name to a stock ticker (e.g., "Tesla" ➔ `TSLA`) using Yahoo autocomplete and pulls financial ratios, press releases, RSS news, and Tavily search indexes.
2. **Parallel Analyst Nodes**: Six specialized executives calculate scores (0-100) and draft individual rationale.
3. **State Channel Reducer**: Merges the asynchronous inputs. To prevent parallel nodes from overwriting each other's keys, a custom key-specific state channel reducer `(a, b) => ({ ...a, ...b })` is implemented.
4. **Consensus Builder (Gate Sync)**: Acts as a synchronization barrier. If any analyst report is missing, it returns an empty object, pausing execution. Once all 6 analyst reports are present, it evaluates split votes and conflicting claims.
5. **Chairperson AI**: Combines all materials, resolves the final `INVEST` / `PASS` verdict, establishes a confidence rating, compiles a legal-style Board Resolution document, and generates action items.

---

## 🧠 Key Decisions & Trade-Offs

1. **Client-Side vs. Server-Side PDF Generation**:
   * *Decision*: Implemented client-side PDF generation using `jsPDF` rather than a server-side parser (like Puppeteer or PDFKit).
   * *Rationale*: Client-side rendering is faster, consumes zero server memory, avoids serverless deployment timeouts (like Vercel 10s limits), and operates 100% locally.
2. **Server-Sent Events (SSE) for Real-Time Streaming**:
   * *Decision*: Used SSE for streaming the state of the graph nodes instead of standard REST or WebSockets.
   * *Rationale*: Multi-agent workflows take 10-25 seconds due to network calls. SSE allows streaming progress increments easily over normal HTTP without the overhead of WebSockets.
3. **Synchronous Node Gates**:
   * *Decision*: Added validation gates inside the Consensus and Chairperson nodes.
   * *Rationale*: LangGraph.js triggers downstream nodes as soon as *any* incoming edge completes. The guard gate prevents these nodes from evaluating early with null properties, acting as an elegant parallel join/barrier sync.

---

## 📝 Example Run: Tesla (TSLA)

Below is the raw console output from running the CLI test:

```text
================================================================
Starting Local Boardroom AI Committee Run for: Tesla
================================================================

>>> Node finished execution: [RESEARCH]
    Mapped Ticker: TSLA
    Sector: Technology
    Industry: Enterprise Technology
>>> Node finished execution: [CFO]
    Vote: INVEST | Score: 100
    Reasoning: CFO AI reports a financial score of 100/100. Profit margin is 13.0% and operating cash flow is $4.94B...
>>> Node finished execution: [CRO]
    Vote: INVEST | Score: 70
    Reasoning: CRO AI identifies a risk score of 70/100. Liquidity cushions are stable with a quick ratio of 1.50x....
>>> Node finished execution: [ESG]
    Vote: INVEST | Score: 75
    Reasoning: ESG Analyst AI reports sustainability compliance score of 75/100. Environmental metrics reveal proper Scope emissions auditing and renewable power targets...
>>> Node finished execution: [MARKET]
    Vote: INVEST | Score: 95
    Reasoning: Market Analyst AI scores industry positioning at 95/100. The business operates within Enterprise Technology. Revenue growth is 12.4%...
>>> Node finished execution: [NEWS]
    Vote: INVEST | Score: 70
    Reasoning: News Analyst AI maps news cycle momentum at 70/100. Analysis of recent headlines reveals a bullish press attitude...
>>> Node finished execution: [TECH]
    Vote: INVEST | Score: 85
    Reasoning: Technology Analyst AI details a tech moat score of 85/100. Proprietary R&D structures and AI assets...
>>> Node finished execution: [CONSENSUS]
    Summary: The committee is largely aligned on the opportunity. Financial metrics are supported by strong market CAGR, though risks related to competitive moats or regulatory requirements were debated.
    Disagreements: 
>>> Node finished execution: [CHAIRPERSON]

================================================================
BOARDROOM OUTCOME: INVEST
Confidence: 83%
Resolution: "RESOLVED, that the Boardroom Investment Committee has analyzed all reports, financial parameters, risk audits, and market trends for "Tesla, Inc." (TSLA). By a vote of 6 to 0, the Committee formally resolves to INVEST this opportunity, citing a confidence rating of 83%."
Top Opportunities: Expanding global distribution networks to increase market penetration.; Proprietary R&D investments driving product innovation.; Potential for margin expansion through supply chain automation.
Top Risks: Regulatory scrutiny in key operating regions.; High capital expenditures pressure near-term cash flows.; Competitive pressures from agile, low-cost manufacturers.
Action Items: Conduct detailed operational due diligence.; Engage legal counsel to draft investment agreements or monitors.; Review ESG implementation goals and set compliance checkpoints.
================================================================
```

---

## 🔮 Future Improvements (With More Time)

1. **Persistent Vector Database (RAG)**: Store quarterly SEC filing PDFs (10-K, 10-Q) in a vector DB (e.g., Pinecone or pgvector) to let analysts query historical financial footnotes.
2. **Interactive Chat Override**: Allow users to type comments into the middle of the board meeting (e.g., "Ask the Tech Analyst if they factored in the new solid-state battery competitor"), interrupting the graph execution to adjust node prompts dynamically.
3. **Advanced WebSocket Room Deliberations**: Allow multiple human team members to log in, see the same board votes, and vote alongside the AI committee.
