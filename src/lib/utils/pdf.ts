import { jsPDF } from 'jspdf';
import { CommitteeState } from '../agents/state';

export function exportCommitteeReportPDF(state: CommitteeState) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;

  let y = margin;

  // Helper: Draw horizontal separator line
  const drawSeparator = (hY: number) => {
    doc.setDrawColor(210, 214, 219);
    doc.setLineWidth(0.2);
    doc.line(margin, hY, pageWidth - margin, hY);
  };

  // Helper: Add page if space is low
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
      drawHeaderFooter();
    }
  };

  // Helper: Draw nice Header/Footer on pages
  const drawHeaderFooter = () => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('BOARDROOM AI  |  MULTI-AGENT INVESTMENT MEMORANDUM', margin, 12);
    doc.text(`CONFIDENTIAL  -  ${state.ticker}`, pageWidth - margin - 30, 12);
    doc.line(margin, 14, pageWidth - margin, 14);
    
    // Page count/footer
    doc.text('FOR INTERNAL VC BOARD REVIEW ONLY', margin, pageHeight - 10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - margin - 35, pageHeight - 10);
  };

  // ================= PAGE 1 =================
  drawHeaderFooter();
  y = 25;

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42); // slate 900
  doc.text('INVESTMENT COMMITTEE MEMORANDUM', margin, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`Board Audit & Quantitative Risk Assessment  |  ${state.companyName} (${state.ticker})`, margin, y);
  y += 12;

  // Decision Box
  const dec = state.finalResolution?.decision || 'PASS';
  const conf = state.finalResolution?.confidence || 0;
  
  doc.setFillColor(dec === 'INVEST' ? 240 : 254, dec === 'INVEST' ? 253 : 242, dec === 'INVEST' ? 250 : 242); // mint green or light rose
  doc.setDrawColor(dec === 'INVEST' ? 16 : 244, dec === 'INVEST' ? 185 : 63, dec === 'INVEST' ? 129 : 94);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  // Text inside Decision Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(dec === 'INVEST' ? 6 : 159, dec === 'INVEST' ? 95 : 18, dec === 'INVEST' ? 70 : 57);
  doc.text(`COMMITTEE VERDICT: ${dec}`, margin + 8, y + 9);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`The multi-agent consensus engine resolved with an aggregate confidence factor of `, margin + 8, y + 16);
  doc.setFont('helvetica', 'bold');
  doc.text(`${conf}%`, margin + 128, y + 16);
  y += 34;

  // Financial Quick Metrics
  const fin = state.researchData.financials;
  if (fin) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Key Market & Valuation Metrics', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    
    const metricLeftX = margin + 4;
    const metricRightX = margin + contentWidth / 2 + 4;
    
    // Left column
    doc.text(`Sector / Industry:  ${fin.sector} / ${fin.industry}`, metricLeftX, y);
    doc.text(`Share Price:  $${fin.price.toFixed(2)} USD`, metricLeftX, y + 5);
    doc.text(`Market Cap:  $${(fin.marketCap / 1e9).toFixed(2)}B USD`, metricLeftX, y + 10);
    doc.text(`P/E Ratio:  ${fin.peRatio !== null ? fin.peRatio.toFixed(1) : 'N/A'}`, metricLeftX, y + 15);
    
    // Right column
    doc.text(`EPS:  ${fin.eps !== null ? `$${fin.eps.toFixed(2)}` : 'N/A'}`, metricRightX, y);
    doc.text(`Operating Margin:  ${fin.operatingMargin !== null ? `${(fin.operatingMargin * 100).toFixed(1)}%` : 'N/A'}`, metricRightX, y + 5);
    doc.text(`Debt Ratio:  ${state.researchData.balanceSheet?.debtToEquity.toFixed(2) || 'N/A'}x`, metricRightX, y + 10);
    doc.text(`Free Cash Flow:  $${(fin.freeCashFlow / 1e6).toFixed(1)}M USD`, metricRightX, y + 15);

    y += 24;
  }

  // Formal Resolution
  if (state.finalResolution?.resolutionText) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Board Resolution', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const splitText = doc.splitTextToSize(state.finalResolution.resolutionText, contentWidth);
    doc.text(splitText, margin, y);
    y += splitText.length * 4.5 + 8;
  }

  // Consensus Summary
  if (state.consensusSummary?.summary) {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Executive Consensus Summary', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const splitSummary = doc.splitTextToSize(state.consensusSummary.summary, contentWidth);
    doc.text(splitSummary, margin, y);
    y += splitSummary.length * 4.5 + 8;
  }

  // ================= PAGE 2 =================
  doc.addPage();
  y = margin;
  drawHeaderFooter();
  y = 25;

  // Executive Committee Voting Breakdown
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text('Executive Committee Votes & Quantitative Audits', margin, y);
  y += 8;

  const reps = state.reports;
  const execList = [
    { name: 'CFO AI', rep: reps.cfo, focus: 'Financial Analysis & Valuations' },
    { name: 'Risk Officer AI', rep: reps.cro, focus: 'Liquidity, Solvency & Lawsuits' },
    { name: 'Market Analyst AI', rep: reps.market, focus: 'Moats, CAGR & Sector Placement' },
    { name: 'Tech Analyst AI', rep: reps.tech, focus: 'Proprietary IP & AI Moat' },
    { name: 'News Analyst AI', rep: reps.news, focus: 'Sentiment & Press Coverage' },
    { name: 'ESG Analyst AI', rep: reps.esg, focus: 'Ecology Compliance & Governance' },
  ];

  execList.forEach((exec) => {
    if (!exec.rep) return;
    ensureSpace(35);
    
    // Draw header box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.15);
    doc.roundedRect(margin, y, contentWidth, 22, 1, 1, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${exec.name}  -  Score: ${exec.rep.score}/100`, margin + 4, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const v = exec.rep.recommendation;
    doc.setTextColor(v === 'INVEST' ? 16 : 220, v === 'INVEST' ? 120 : 38, v === 'INVEST' ? 60 : 38);
    doc.text(`Vote: ${v}`, margin + contentWidth - 24, y + 5.5);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Scope: ${exec.focus}`, margin + 4, y + 9.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const splitReason = doc.splitTextToSize(exec.rep.reasoning, contentWidth - 8);
    doc.text(splitReason, margin + 4, y + 14.5);

    y += 28;
  });

  // ================= PAGE 3 =================
  doc.addPage();
  y = margin;
  drawHeaderFooter();
  y = 25;

  // Strengths / Opportunities
  if (state.finalResolution?.opportunities) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(16, 120, 60); // Green
    doc.text('Key Strengths & Growth Opportunities', margin, y);
    y += 7;

    state.finalResolution.opportunities.forEach((op) => {
      ensureSpace(12);
      doc.setFillColor(16, 120, 60);
      doc.circle(margin + 2, y - 1, 0.8, 'F');
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const splitOp = doc.splitTextToSize(op, contentWidth - 6);
      doc.text(splitOp, margin + 6, y);
      y += splitOp.length * 4.5 + 4;
    });
    y += 4;
  }

  // Risks
  if (state.finalResolution?.risks) {
    ensureSpace(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(220, 38, 38); // Red
    doc.text('Critical Risks & Threat Factors', margin, y);
    y += 7;

    state.finalResolution.risks.forEach((rk) => {
      ensureSpace(12);
      doc.setFillColor(220, 38, 38);
      doc.circle(margin + 2, y - 1, 0.8, 'F');
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const splitRk = doc.splitTextToSize(rk, contentWidth - 6);
      doc.text(splitRk, margin + 6, y);
      y += splitRk.length * 4.5 + 4;
    });
    y += 4;
  }

  // Action Items
  if (state.finalResolution?.actionItems) {
    ensureSpace(25);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text('Required Action Items & Next Steps', margin, y);
    y += 7;

    state.finalResolution.actionItems.forEach((ai, index) => {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(79, 70, 229);
      doc.text(`[${index + 1}]`, margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const splitAi = doc.splitTextToSize(ai, contentWidth - 10);
      doc.text(splitAi, margin + 8, y);
      y += splitAi.length * 4.5 + 4;
    });
  }

  // Save the PDF document
  doc.save(`BoardroomAI_Report_${state.ticker}.pdf`);
}
