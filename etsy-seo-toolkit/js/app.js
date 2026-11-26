(function () {
  const STORAGE_KEY = "rankcraft_etsy_toolkit_v1";
  window.RankCraftTools = window.RankCraftTools || {};

  const defaultState = {
    activeTool: "tag-optimizer",
    darkMode: false,
    tagOptimizer: {
      seed: "wedding budget planner",
      modifiers: "google sheets, excel template, printable pdf, editable, instant download, bridal shower",
      tags: []
    },
    listingAudit: {
      title: "Wedding Budget Planner Spreadsheet Google Sheets & Excel Editable Bridal Tracker",
      tags: "wedding budget tracker, bridal budget planner, wedding expense sheet, editable spreadsheet, printable wedding list, budget planner template, wedding cost tracker, engaged couple gift, wedding planning pdf, finance tracker",
      descriptionLead: "Plan your dream wedding without stress using this editable wedding budget planner spreadsheet for Google Sheets and Excel."
    },
    keywordFinder: {
      colA: "budget planner\nexpense tracker",
      colB: "google sheets\nexcel template\nprintable pdf",
      colC: "for couples\nminimalist\ninstant download",
      competitorTags: "budget spreadsheet, monthly expense sheet, couples finance planner, printable money tracker"
    },
    copyBuilder: {
      productName: "Minimalist Paycheck Budget Tracker",
      keywords: "paycheck budget tracker, google sheets budget, biweekly money planner",
      features: "Automated monthly & biweekly summary\nDebt payoff progress bar\nWorks in Google Sheets and Excel\nInstant digital download",
      audience: "budget-conscious individuals and families",
      isDigital: true
    },
    profitCalc: {
      price: 12.0,
      shipping: 0.0,
      cost: 0.5,
      processingRate: 3.0,
      processingFixed: 0.25,
      offsiteAdRate: 0,
      monthlyAdSpend: 30.0,
      conversionsFromAds: 10
    }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        tagOptimizer: { ...defaultState.tagOptimizer, ...(parsed.tagOptimizer || {}) },
        listingAudit: { ...defaultState.listingAudit, ...(parsed.listingAudit || {}) },
        keywordFinder: { ...defaultState.keywordFinder, ...(parsed.keywordFinder || {}) },
        copyBuilder: { ...defaultState.copyBuilder, ...(parsed.copyBuilder || {}) },
        profitCalc: { ...defaultState.profitCalc, ...(parsed.profitCalc || {}) }
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function applyTheme() {
    document.body.classList.toggle("dark", Boolean(state.darkMode));
  }

  function renderNav() {
    const nav = document.getElementById("nav-list");
    nav.innerHTML = "";
    window.TOOLS_CONFIG.forEach((tool) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-btn" + (state.activeTool === tool.id ? " active" : "");
      btn.textContent = tool.title;
      btn.addEventListener("click", () => {
        state.activeTool = tool.id;
        saveState();
        render();
      });
      nav.appendChild(btn);
    });
  }

  function render() {
    applyTheme();
    renderNav();
    const tool = window.TOOLS_CONFIG.find((t) => t.id === state.activeTool) || window.TOOLS_CONFIG[0];
    document.getElementById("active-tool-title").textContent = tool.title;
    document.getElementById("active-tool-desc").textContent = tool.description;
    document.getElementById("topbar-actions").innerHTML = "";

    const workspace = document.getElementById("tool-workspace");
    workspace.innerHTML = "";
    tool.render(state, saveState, workspace);
  }

  window.RankCraftHelpers = {
    escapeHtml(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    },
    copyText(text, btnEl) {
      if (!text) return;
      navigator.clipboard?.writeText(text).catch(() => {});
      if (btnEl) {
        const prev = btnEl.textContent;
        btnEl.textContent = "Copied!";
        setTimeout(() => {
          btnEl.textContent = prev;
        }, 1200);
      }
    }
  };

  document.getElementById("theme-toggle").addEventListener("click", () => {
    state.darkMode = !state.darkMode;
    saveState();
    applyTheme();
  });

  document.getElementById("reset-state").addEventListener("click", () => {
    state = structuredClone(defaultState);
    saveState();
    render();
  });

  render();
})();
