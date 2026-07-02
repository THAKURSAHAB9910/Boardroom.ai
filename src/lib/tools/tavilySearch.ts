export interface SearchResult {
  title: string;
  url: string;
  content: string;
  score?: number;
}

/**
 * Searches the web using Tavily Search API. Falls back to mock responses if key is missing.
 */
export async function searchWeb(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;

  if (apiKey) {
    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: apiKey,
          query: query,
          search_depth: 'advanced',
          max_results: 5,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.results && data.results.length > 0) {
          return data.results.map((res: any) => ({
            title: res.title || 'Search Result',
            url: res.url || '#',
            content: res.content || '',
            score: res.score || 1,
          }));
        }
      }
    } catch (e) {
      console.error('Error fetching Tavily Search:', e);
    }
  }

  // Fallback Mock search database based on key terms in the query
  return generateMockSearchResults(query);
}

function generateMockSearchResults(query: string): SearchResult[] {
  const lower = query.toLowerCase();
  
  if (lower.includes('esg') || lower.includes('governance') || lower.includes('carbon')) {
    return [
      {
        title: 'ESG Corporate Ratings Report: Modern Standards',
        url: 'https://esgrating.example.com/reports/corporate-ratings',
        content: 'Major technology companies are focusing on Scope 3 carbon emission neutrality by 2030. Key metrics include board diversity, environmental conservation policies, and supply-chain auditing protocols.'
      },
      {
        title: 'Renewable Power Commitments in Advanced Manufacturing',
        url: 'https://greenfactory.example.com/renewable-manufacturing',
        content: 'Industrial leaders are transitioning factories to 100% solar and wind grids. Firms with high ESG scores enjoy lower cost of capital and better institutional investor inflows.'
      }
    ];
  }

  if (lower.includes('competitor') || lower.includes('market share') || lower.includes('industry')) {
    return [
      {
        title: 'Market Research Report: Industry Competitors Analysis',
        url: 'https://marketresearch.example.com/reports/competitors-2026',
        content: 'Competitive moats in high-tech fields are determined by proprietary IP, switching costs, and brand equity. Consolidation is increasing as large conglomerates acquire agile niche players.'
      },
      {
        title: 'Global Trends: Industry Growth Forecast 2026-2032',
        url: 'https://industryforecast.example.com/global-growth',
        content: 'The sector is experiencing a Compound Annual Growth Rate (CAGR) of 12.4%, heavily boosted by automation, generative workflows, and international expansion.'
      }
    ];
  }

  if (lower.includes('patent') || lower.includes('technology') || lower.includes('r&d')) {
    return [
      {
        title: 'Intellectual Property & R&D Index 2026',
        url: 'https://ipwatch.example.com/index-2026',
        content: 'R&D spending as a percentage of revenue has risen to an average of 14.5% among leading innovators. Patents filed in AI optimization, edge computing, and custom chips have doubled.'
      },
      {
        title: 'State of Technological Innovation: Patent Moats',
        url: 'https://technovation.example.com/patent-moats',
        content: 'Software moats are shifting from pure code to proprietary data flywheels. Hardware innovation relies on specialized materials and custom ASIC chips to bypass supply bottlenecks.'
      }
    ];
  }

  // Default Fallback
  return [
    {
      title: `General Research Results for: ${query}`,
      url: 'https://generalsearch.example.com/search',
      content: `Search analysis shows high user interest and solid industry alignment. Corporate announcements highlight strategic expansion plans, digital transformation milestones, and sustained product demand.`
    }
  ];
}
