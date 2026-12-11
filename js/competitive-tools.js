(function () {
  "use strict";

  const STORAGE_KEY = "rankcraft_research_tools_v1";
  const DEFAULT_STATE = {
    shopCompare: {
      own: { listings: "50", sales: "1200", price: "14.00", age: "730" },
      competitor: { listings: "180", sales: "4200", price: "18.00", age: "1460" }
    },
    bulkListings:
      "Minimalist Wedding Budget Spreadsheet | wedding budget, budget spreadsheet, google sheets | Plan your wedding budget with a spreadsheet for vendor costs, guest expenses, payment dates, and savings goals. Includes Google Sheets and Excel files with setup instructions.\n" +
      "Printable Wedding Planner Checklist | wedding planner, wedding checklist, bridal organizer | Keep wedding planning organized with a printable checklist for venue visits, vendor bookings, guest lists, timelines, and day-of details."
  };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return {
        shopCompare: {
          own: { ...DEFAULT_STATE.shopCompare.own, ...(saved && saved.shopCompare && saved.shopCompare.own) },
          competitor: { ...DEFAULT_STATE.shopCompare.competitor, ...(saved && saved.shopCompare && saved.shopCompare.competitor) }
        },
        bulkListings: saved && typeof saved.bulkListings === "string" ? saved.bulkListings : DEFAULT_STATE.bulkListings
      };
    } catch (error) {
      console.error("Could not load research tool data.", error);
      return {
        shopCompare: {
          own: { ...DEFAULT_STATE.shopCompare.own },
          competitor: { ...DEFAULT_STATE.shopCompare.competitor }
        },
        bulkListings: DEFAULT_STATE.bulkListings
      };
    }
  }

  const state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save research tool data.", error);
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function number(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  function money(value) {
    return `$${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function readMainView() {
    try {
      const saved = JSON.parse(localStorage.getItem("rankcraft_20_light_v1") || "null");
      return saved && saved.view;
    } catch (_) {
      return "";
    }
  }

  function setActiveTab(view) {
    document.querySelectorAll(".tab").forEach((button) => {
      button.classList.toggle("active", button.dataset.v === view);
    });
  }

  function renderShopCompare(mount) {
    const own = state.shopCompare.own;
    const competitor = state.shopCompare.competitor;
    mount.innerHTML = `
      <div class="view-header">
        <div class="view-title">Shop Comparison Workbench</div>
        <div class="view-desc">Compare manually observed public shop metrics. Estimates are directional and are not Etsy-provided analytics.</div>
      </div>
      <div class="grid-2">
        <div>
          <h2>Your Shop</h2>
          <label for="sc-own-listings">Active listings</label>
          <input id="sc-own-listings" type="number" min="0" step="1" value="${escapeHtml(own.listings)}" />
          <label for="sc-own-sales">Lifetime sales</label>
          <input id="sc-own-sales" type="number" min="0" step="1" value="${escapeHtml(own.sales)}" />
          <label for="sc-own-price">Average item price (USD)</label>
          <input id="sc-own-price" type="number" min="0" step="0.01" value="${escapeHtml(own.price)}" />
          <label for="sc-own-age">Shop age (days)</label>
          <input id="sc-own-age" type="number" min="0" step="1" value="${escapeHtml(own.age)}" />
        </div>
        <div>
          <h2>Comparison Shop</h2>
          <label for="sc-comp-listings">Active listings</label>
          <input id="sc-comp-listings" type="number" min="0" step="1" value="${escapeHtml(competitor.listings)}" />
          <label for="sc-comp-sales">Lifetime sales</label>
          <input id="sc-comp-sales" type="number" min="0" step="1" value="${escapeHtml(competitor.sales)}" />
          <label for="sc-comp-price">Average item price (USD)</label>
          <input id="sc-comp-price" type="number" min="0" step="0.01" value="${escapeHtml(competitor.price)}" />
          <label for="sc-comp-age">Shop age (days)</label>
          <input id="sc-comp-age" type="number" min="0" step="1" value="${escapeHtml(competitor.age)}" />
        </div>
      </div>
      <div id="shop-compare-results" aria-live="polite"></div>
      <div class="helper">Gross sales use lifetime sales × your entered average item price. Sales per day use shop age; actual revenue, fees, refunds, and active listing counts may differ.</div>
    `;

    function paintResults() {
      const rows = [
        ["Your shop", state.shopCompare.own],
        ["Comparison shop", state.shopCompare.competitor]
      ];
      document.getElementById("shop-compare-results").innerHTML = `
        <div class="grid-2" style="margin-top:14px;">
          ${rows.map(([label, shop]) => {
            const listings = number(shop.listings);
            const sales = number(shop.sales);
            const price = number(shop.price);
            const age = number(shop.age);
            return `<div class="kpi">
              <div class="kpi-label">${label}</div>
              <div class="kpi-val" style="font-size:1rem;">${listings.toLocaleString()} listings · ${sales.toLocaleString()} sales</div>
              <div class="helper">Sales per listing: ${listings ? (sales / listings).toFixed(1) : "N/A"} · Est. gross sales: ${money(sales * price)} · Est. sales/day: ${age ? (sales / age).toFixed(2) : "N/A"}</div>
            </div>`;
          }).join("")}
        </div>`;
    }

    [
      ["sc-own-listings", own, "listings"],
      ["sc-own-sales", own, "sales"],
      ["sc-own-price", own, "price"],
      ["sc-own-age", own, "age"],
      ["sc-comp-listings", competitor, "listings"],
      ["sc-comp-sales", competitor, "sales"],
      ["sc-comp-price", competitor, "price"],
      ["sc-comp-age", competitor, "age"]
    ].forEach(([id, shop, key]) => {
      document.getElementById(id).addEventListener("input", (event) => {
        shop[key] = event.currentTarget.value;
        saveState();
        paintResults();
      });
    });
    paintResults();
  }

  function auditListing(line, index) {
    const fields = line.split("|");
    const title = (fields[0] || "").trim();
    const tags = (fields[1] || "").split(",").map((tag) => tag.trim()).filter(Boolean);
    const description = fields.slice(2).join("|").trim();
    const uniqueTags = new Set(tags.map((tag) => tag.toLowerCase()));
    const validTags = tags.filter((tag) => tag.length <= 20);
    const opening = description.slice(0, 160).toLowerCase();
    const titleWords = [...new Set((title.toLowerCase().match(/[a-z0-9]{4,}/g) || []))];
    const matchedWords = titleWords.filter((word) => opening.includes(word)).length;
    const titlePoints = title.length > 0 && title.length <= 140
      ? (title.length >= 50 ? 20 : 10)
      : 0;
    const tagCountPoints = Math.round(Math.min(tags.length, 13) / 13 * 15);
    const uniquePoints = tags.length ? Math.round(uniqueTags.size / tags.length * 10) : 0;
    const tagLengthPoints = tags.length ? Math.round(validTags.length / tags.length * 10) : 0;
    const descriptionPoints = Math.round(Math.min(description.length, 160) / 160 * 20);
    const keywordPoints = titleWords.length ? Math.round(matchedWords / titleWords.length * 25) : 0;
    const score = titlePoints + tagCountPoints + uniquePoints + tagLengthPoints + descriptionPoints + keywordPoints;
    const issues = [];

    if (!title || title.length > 140) issues.push("Add a title within Etsy's 140-character limit.");
    else if (title.length < 50) issues.push("Consider using more of the available title space with relevant phrases.");
    if (tags.length !== 13) issues.push(`Use all 13 tag slots (currently ${tags.length}).`);
    if (uniqueTags.size !== tags.length) issues.push("Remove duplicate tags.");
    if (validTags.length !== tags.length) issues.push("Shorten tags that exceed 20 characters.");
    if (description.length < 160) issues.push("Add more useful detail to the description.");
    if (titleWords.length && matchedWords === 0) issues.push("Repeat relevant title terms naturally in the description opening.");

    return { index, title, score, tags: tags.length, issues };
  }

  function renderBulkAudit(mount) {
    mount.innerHTML = `
      <div class="view-header">
        <div class="view-title">Bulk Listing Audit</div>
        <div class="view-desc">Review multiple draft listings at once. One listing per line, using: title | comma-separated tags | description.</div>
      </div>
      <label for="bulk-listings-input">Listings to review</label>
      <textarea id="bulk-listings-input" rows="9" placeholder="Title | tag one, tag two, ... | Description">${escapeHtml(state.bulkListings)}</textarea>
      <div class="btn-row">
        <button class="btn btn-accent" id="bulk-audit-export" type="button">Download Audit CSV</button>
      </div>
      <div id="bulk-audit-results" aria-live="polite"></div>
      <div class="helper">Scores are checklist guidance, not a prediction of Etsy search placement. Keep each listing on one line; separate its title, tags, and description with vertical bars.</div>
    `;

    function getResults() {
      return state.bulkListings.split(/\r?\n/).map((line, index) => line.trim() ? auditListing(line, index + 1) : null).filter(Boolean);
    }

    function paintResults() {
      const results = getResults();
      const average = results.length ? Math.round(results.reduce((sum, item) => sum + item.score, 0) / results.length) : 0;
      document.getElementById("bulk-audit-results").innerHTML = `
        <div class="grid-3" style="margin-top:14px;">
          <div class="kpi"><div class="kpi-label">Listings Reviewed</div><div class="kpi-val">${results.length}</div></div>
          <div class="kpi"><div class="kpi-label">Average Checklist Score</div><div class="kpi-val">${average} / 100</div></div>
          <div class="kpi"><div class="kpi-label">Needs Review</div><div class="kpi-val">${results.filter((item) => item.score < 70).length}</div></div>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>#</th><th>Title</th><th>Score</th><th>Tags</th><th>Suggested fixes</th></tr></thead>
            <tbody>${results.map((item) => `<tr>
              <td>${item.index}</td>
              <td>${escapeHtml(item.title || "(missing title)")}</td>
              <td><span class="badge ${item.score >= 70 ? "b-low" : "b-mid"}">${item.score}/100</span></td>
              <td>${item.tags}/13</td>
              <td>${escapeHtml(item.issues.join(" ")) || "No checklist issues found."}</td>
            </tr>`).join("") || `<tr><td colspan="5" class="sub">Add at least one listing to see its audit.</td></tr>`}</tbody>
          </table>
        </div>`;
    }

    document.getElementById("bulk-listings-input").addEventListener("input", (event) => {
      state.bulkListings = event.currentTarget.value;
      saveState();
      paintResults();
    });
    document.getElementById("bulk-audit-export").addEventListener("click", () => {
      const rows = [
        ["Listing", "Title", "Score", "Tags", "Suggested fixes"],
        ...getResults().map((item) => [item.index, item.title, item.score, item.tags, item.issues.join("; ")])
      ];
      const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "etsy-bulk-listing-audit.csv";
      link.click();
      URL.revokeObjectURL(url);
    });
    paintResults();
  }

  function render(view) {
    const mount = document.getElementById("viewMount");
    if (!mount) return;
    setActiveTab(view);
    if (view === "shopcompare") renderShopCompare(mount);
    if (view === "bulkaudit") renderBulkAudit(mount);
  }

  document.querySelectorAll('.tab[data-v="shopcompare"], .tab[data-v="bulkaudit"]').forEach((button) => {
    button.addEventListener("click", () => render(button.dataset.v));
  });

  const currentView = readMainView();
  if (currentView === "shopcompare" || currentView === "bulkaudit") render(currentView);
})();
