window.TOOLS_CONFIG = [
  {
    id: "tag-optimizer",
    title: "13-Tag Optimizer",
    description: "Generate and validate multi-word Etsy tags (strictly <= 20 characters each).",
    render: (state, save) => window.RankCraftTools.renderTagOptimizer(state, save)
  },
  {
    id: "listing-audit",
    title: "Listing SEO Audit",
    description: "Score your Etsy title, 13 tags, and description lead out of 100 points.",
    render: (state, save) => window.RankCraftTools.renderListingAudit(state, save)
  },
  {
    id: "keyword-finder",
    title: "Keyword Combiner & Gap",
    description: "Combine niche, format, and buyer modifiers or spot missing competitor tags.",
    render: (state, save) => window.RankCraftTools.renderKeywordFinder(state, save)
  },
  {
    id: "copy-builder",
    title: "Title & Description Builder",
    description: "Draft SEO-friendly Etsy titles (<= 140 chars) and structured listing copy.",
    render: (state, save) => window.RankCraftTools.renderCopyBuilder(state, save)
  },
  {
    id: "profit-calc",
    title: "Profit & Ads Calculator",
    description: "Calculate Etsy fees, net profit margin, and break-even ROAS per sale.",
    render: (state, save) => window.RankCraftTools.renderProfitCalc(state, save)
  }
];
