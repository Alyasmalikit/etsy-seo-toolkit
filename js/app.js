const TOOLS = {
  tags: {
    title: "13-Tag Optimizer",
    desc: "Validate Etsy's 20-character tag cap, clean punctuation, and spot repeated root words."
  },
  combiner: {
    title: "Keyword Combiner",
    desc: "Mix modifiers, products, and formats into long-tail phrases and filter valid 20-char tags."
  },
  extractor: {
    title: "Tag Frequency Miner",
    desc: "Paste tags from competing listings to rank the most repeated phrases."
  },
  comparator: {
    title: "Listing Comparator",
    desc: "Compare your title and tags against a competitor listing to find missing keywords."
  },
  audit: {
    title: "Listing SEO Audit",
    desc: "Check title length, tag count, 20-char compliance, and opening description length."
  },
  builder: {
    title: "Title & Description Builder",
    desc: "Draft a structured Etsy listing title and scannable product description."
  },
  shopkit: {
    title: "Shop Name & Policies",
    desc: "Generate 20-character shop name ideas and copy ready-to-use shop policies."
  },
  profit: {
    title: "Profit & Ads CPC Calculator",
    desc: "Calculate Etsy fees, net profit before ads, break-even ROAS, and max profitable CPC."
  }
};

const STORAGE_KEY = "rankcraft_workspace_v3";

const state = {
  activeTool: "tags",
  tags: [
    "wedding planner", "digital planner", "goodnotes template", "bridal organizer",
    "wedding checklist", "ipad planner", "printable binder", "bride gift",
    "engagement gift", "wedding budget", "guest list tracker", "boho wedding",
    "instant download"
  ],
  combiner: {
    a: "minimalist\ngoogle sheets\nprintable",
    b: "budget tracker\npaycheck planner",
    c: "template\n2026"
  },
  extractorRaw:
    "wedding planner, digital planner, goodnotes template, bridal organizer, wedding checklist\n" +
    "digital planner, wedding budget, guest list tracker, wedding planner, ipad planner\n" +
    "goodnotes template, wedding planner, bridal gift, engagement gift, digital planner",
  comparator: {
    myTitle: "Minimalist Budget Spreadsheet Google Sheets Template",
    myTags: "budget spreadsheet, google sheets, budget template, expense tracker",
    theirTitle: "Monthly Budget Spreadsheet Google Sheets & Excel Paycheck Tracker",
    theirTags: "budget spreadsheet, paycheck budget, savings tracker, personal finance, excel budget"
  },
  audit: {
    title: "Digital Wedding Planner GoodNotes Template & Bridal Organizer Book",
    tags: "wedding planner, digital planner, goodnotes template, bridal organizer, wedding checklist",
    desc: "Plan your wedding effortlessly with hyperlinked pages for budget, guest list, timeline, and vendor notes."
  },
  builder: {
    mainKw: "Digital Wedding Planner GoodNotes",
    subKw: "Bridal Organizer & Checklist",
    includes: "60+ Hyperlinked Pages, Budget Tracker, Guest List Sheet",
    delivery: "digital"
  },
  shopkit: {
    niche: "Sheets",
    type: "digital"
  },
  profit: {
    price: 15,
    shipCharged: 0,
    cogs: 0,
    shipCost: 0,
    convRate: 3,
    offsite: 0
  }
};

let lastGeneratedCombos = [];
let lastExtractedTop = [];

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}

function copyVal(text, label = "Copied to clipboard") {
  if (!text || !String(text).trim()) {
    toast("Nothing to copy yet");
    return;
  }
  navigator.clipboard.writeText(String(text)).then(() => toast(label));
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    Object.assign(state, parsed);
    if (parsed.combiner) Object.assign(state.combiner, parsed.combiner);
    if (parsed.comparator) Object.assign(state.comparator, parsed.comparator);
    if (parsed.audit) Object.assign(state.audit, parsed.audit);
    if (parsed.builder) Object.assign(state.builder, parsed.builder);
    if (parsed.shopkit) Object.assign(state.shopkit, parsed.shopkit);
    if (parsed.profit) Object.assign(state.profit, parsed.profit);
  } catch (_) {}
}

function stemWord(word) {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/ies$/, "y")
    .replace(/(es|s)$/, "");
}

function setActiveTool(toolKey) {
  if (!TOOLS[toolKey]) toolKey = "tags";
  state.activeTool = toolKey;
  saveState();

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tool === toolKey);
  });

  document.getElementById("activeToolTitle").textContent = TOOLS[toolKey].title;
  document.getElementById("activeToolDesc").textContent = TOOLS[toolKey].desc;
  document.getElementById("sidebar").classList.remove("open");

  renderTool(toolKey);
}

function renderTool(toolKey) {
  const mount = document.getElementById("toolMount");

  if (toolKey === "tags") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-toolbar">
          <div class="card-title">Tag Manager (Max 13 Tags &middot; Max 20 Chars Each)</div>
          <div class="preset-row">
            <button class="btn btn-sm" id="presetPlanner">Preset: Wedding Planner</button>
            <button class="btn btn-sm" id="presetArt">Preset: Wall Art</button>
          </div>
        </div>
        <div class="field">
          <label for="newTagInput">Add tag(s) — separate multiple tags with commas</label>
          <div class="input-row">
            <input type="text" id="newTagInput" placeholder="e.g. minimalist planner, digital notebook" />
            <button class="btn btn-primary" id="addTagBtn">Add Tag</button>
          </div>
        </div>
        <div class="grid-3">
          <div class="metric-box"><div class="metric-label">Tags Used</div><div class="metric-value" id="mTagCount">0 / 13</div></div>
          <div class="metric-box"><div class="metric-label">Over 20 Chars</div><div class="metric-value" id="mTagOver">0</div></div>
          <div class="metric-box"><div class="metric-label">Repeated Root Words</div><div class="metric-value" id="mTagStems">0</div></div>
        </div>
        <div class="chip-wrap" id="tagChips"></div>
        <div class="helper-note" id="tagStemNote"></div>
        <div class="btn-row">
          <button class="btn btn-primary" id="copyTagsBtn">Copy All Tags</button>
          <button class="btn" id="cleanTagsBtn">Clean &amp; Deduplicate</button>
          <button class="btn" id="csvTagsBtn">Download CSV</button>
          <button class="btn btn-ghost" id="clearTagsBtn">Clear All</button>
        </div>
      </div>
    `;

    const paintTags = () => {
      const stemFreq = {};
      state.tags.forEach((t) => {
        t.split(/\s+/).forEach((w) => {
          const s = stemWord(w);
          if (s.length > 2) stemFreq[s] = (stemFreq[s] || 0) + 1;
        });
      });

      const overCount = state.tags.filter((t) => t.length > 20).length;
      const repeatedRoots = Object.entries(stemFreq).filter(([, c]) => c > 1).map(([k]) => k);

      document.getElementById("mTagCount").textContent = `${state.tags.length} / 13`;
      document.getElementById("mTagOver").textContent = String(overCount);
      document.getElementById("mTagStems").textContent = String(repeatedRoots.length);
      document.getElementById("tagStemNote").textContent = repeatedRoots.length
        ? `Repeated word stems across tags: ${repeatedRoots.slice(0, 8).join(", ")}`
        : "No repeated word stems detected.";

      const wrap = document.getElementById("tagChips");
      wrap.innerHTML = "";
      state.tags.forEach((t, idx) => {
        const hasRepeat = t.split(/\s+/).some((w) => stemFreq[stemWord(w)] > 2);
        const cls = t.length > 20 ? "err" : hasRepeat ? "warn" : "ok";
        const span = document.createElement("span");
        span.className = `chip ${cls}`;
        span.innerHTML = `${t} <span>(${t.length})</span> <button type="button" aria-label="Remove tag">&times;</button>`;
        span.querySelector("button").addEventListener("click", () => {
          state.tags.splice(idx, 1);
          saveState();
          paintTags();
        });
        wrap.appendChild(span);
      });
    };

    const addTags = () => {
      const inp = document.getElementById("newTagInput");
      const items = inp.value.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
      items.forEach((item) => {
        if (state.tags.length < 13 && !state.tags.includes(item)) state.tags.push(item);
      });
      inp.value = "";
      saveState();
      paintTags();
    };

    document.getElementById("addTagBtn").addEventListener("click", addTags);
    document.getElementById("newTagInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addTags();
      }
    });
    document.getElementById("copyTagsBtn").addEventListener("click", () => copyVal(state.tags.join(", "), "Tags copied"));
    document.getElementById("cleanTagsBtn").addEventListener("click", () => {
      const seen = new Set();
      state.tags = state.tags
        .map((t) => t.replace(/[^a-z0-9\s-]/gi, "").replace(/\s+/g, " ").trim().toLowerCase())
        .filter((t) => t && !seen.has(t) && seen.add(t))
        .slice(0, 13);
      saveState();
      paintTags();
      toast("Tags cleaned");
    });
    document.getElementById("csvTagsBtn").addEventListener("click", () => {
      if (!state.tags.length) return toast("No tags to export");
      const rows = ["Tag,Length,Valid20Chars", ...state.tags.map((t) => `"${t}",${t.length},${t.length <= 20 ? "Yes" : "No"}`)];
      const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "etsy-tags.csv";
      a.click();
      URL.revokeObjectURL(url);
    });
    document.getElementById("clearTagsBtn").addEventListener("click", () => {
      state.tags = [];
      saveState();
      paintTags();
    });
    document.getElementById("presetPlanner").addEventListener("click", () => {
      state.tags = ["wedding planner", "digital planner", "goodnotes template", "bridal organizer", "wedding checklist", "ipad planner", "printable binder", "bride gift", "engagement gift", "wedding budget", "guest list tracker", "boho wedding", "instant download"];
      saveState();
      paintTags();
    });
    document.getElementById("presetArt").addEventListener("click", () => {
      state.tags = ["boho wall art", "minimalist print", "living room decor", "abstract print", "neutral wall decor", "printable wall art", "gallery wall set", "mid century art", "bedroom wall art", "digital download", "earthy wall art", "modern home decor", "housewarming gift"];
      saveState();
      paintTags();
    });

    paintTags();
    return;
  }

  if (toolKey === "combiner") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-toolbar">
          <div class="card-title">Keyword Matrix Combiner (One Phrase Per Line)</div>
          <button class="btn btn-sm" id="combPresetBtn">Load Budget Preset</button>
        </div>
        <div class="grid-3">
          <div class="field"><label for="cColA">Group A (Style / Tool)</label><textarea id="cColA" rows="5">${state.combiner.a}</textarea></div>
          <div class="field"><label for="cColB">Group B (Core Product)</label><textarea id="cColB" rows="5">${state.combiner.b}</textarea></div>
          <div class="field"><label for="cColC">Group C (Buyer / Format)</label><textarea id="cColC" rows="5">${state.combiner.c}</textarea></div>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" id="runCombBtn">Generate Phrases</button>
          <button class="btn" id="copyCombBtn">Copy First 13 Valid (&le;20 Chars)</button>
        </div>
        <div class="helper-note" id="combSummary"></div>
        <div class="chip-wrap" id="combChips"></div>
      </div>
    `;

    const runComb = () => {
      state.combiner.a = document.getElementById("cColA").value;
      state.combiner.b = document.getElementById("cColB").value;
      state.combiner.c = document.getElementById("cColC").value;
      saveState();

      const splitLines = (v) => v.split("\n").map((s) => s.trim().toLowerCase()).filter(Boolean);
      const aList = splitLines(state.combiner.a);
      const bList = splitLines(state.combiner.b);
      const cList = splitLines(state.combiner.c);

      const all = [];
      (aList.length ? aList : [""]).forEach((a) => {
        (bList.length ? bList : [""]).forEach((b) => {
          (cList.length ? cList : [""]).forEach((c) => {
            const phrase = [a, b, c].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
            if (phrase && !all.includes(phrase)) all.push(phrase);
          });
        });
      });

      const valid = all.filter((p) => p.length <= 20);
      lastGeneratedCombos = valid;
      document.getElementById("combSummary").textContent = `${all.length} total combinations · ${valid.length} fit within 20 characters.`;
      document.getElementById("combChips").innerHTML = all
        .slice(0, 60)
        .map((p) => `<span class="chip ${p.length <= 20 ? "ok" : "err"}">${p} <span>(${p.length})</span></span>`)
        .join("");
    };

    document.getElementById("runCombBtn").addEventListener("click", runComb);
    document.getElementById("copyCombBtn").addEventListener("click", () => copyVal(lastGeneratedCombos.slice(0, 13).join(", "), "Top 13 tags copied"));
    document.getElementById("combPresetBtn").addEventListener("click", () => {
      state.combiner = { a: "minimalist\ngoogle sheets\nprintable", b: "budget tracker\npaycheck planner", c: "template\n2026" };
      saveState();
      renderTool("combiner");
    });

    runComb();
    return;
  }

  if (toolKey === "extractor") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-toolbar">
          <div class="card-title">Competitor Tag Frequency Miner</div>
          <button class="btn btn-sm" id="extPresetBtn">Load Sample Tags</button>
        </div>
        <div class="field">
          <label for="extInput">Paste tags from multiple listings (comma or line separated)</label>
          <textarea id="extInput" rows="5">${state.extractorRaw}</textarea>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" id="extRunBtn">Rank Frequent Tags</button>
          <button class="btn" id="extCopyBtn">Copy Top 13 Tags</button>
        </div>
        <div class="chip-wrap" id="extChips"></div>
      </div>
    `;

    const runExt = () => {
      state.extractorRaw = document.getElementById("extInput").value;
      saveState();
      const items = state.extractorRaw.split(/[,\n]+/).map((s) => s.trim().toLowerCase()).filter((t) => t && t.length <= 20);
      const counts = {};
      items.forEach((t) => { counts[t] = (counts[t] || 0) + 1; });
      const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      lastExtractedTop = ranked.slice(0, 13).map(([t]) => t);

      document.getElementById("extChips").innerHTML = ranked
        .slice(0, 30)
        .map(([t, c]) => `<span class="chip ${c > 1 ? "ok" : ""}">${t} <span>(${c}x)</span></span>`)
        .join("");
    };

    document.getElementById("extRunBtn").addEventListener("click", runExt);
    document.getElementById("extCopyBtn").addEventListener("click", () => copyVal(lastExtractedTop.join(", "), "Top 13 extracted tags copied"));
    document.getElementById("extPresetBtn").addEventListener("click", () => {
      state.extractorRaw = "wedding planner, digital planner, goodnotes template, bridal organizer, wedding checklist\ndigital planner, wedding budget, guest list tracker, wedding planner, ipad planner\ngoodnotes template, wedding planner, bridal gift, engagement gift, digital planner";
      saveState();
      renderTool("extractor");
    });

    runExt();
    return;
  }

  if (toolKey === "comparator") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-toolbar">
          <div class="card-title">Side-by-Side Listing Keyword Gap Check</div>
          <button class="btn btn-sm" id="cmpPresetBtn">Load Sample</button>
        </div>
        <div class="grid-2">
          <div>
            <div class="field"><label for="cmpMyTitle">Your Title</label><input type="text" id="cmpMyTitle" value="${state.comparator.myTitle}" /></div>
            <div class="field"><label for="cmpMyTags">Your Tags (Comma-separated)</label><textarea id="cmpMyTags" rows="3">${state.comparator.myTags}</textarea></div>
          </div>
          <div>
            <div class="field"><label for="cmpTheirTitle">Competitor Title</label><input type="text" id="cmpTheirTitle" value="${state.comparator.theirTitle}" /></div>
            <div class="field"><label for="cmpTheirTags">Competitor Tags (Comma-separated)</label><textarea id="cmpTheirTags" rows="3">${state.comparator.theirTags}</textarea></div>
          </div>
        </div>
        <div class="card-title" style="margin-top:8px;">Competitor Tags Missing From Your Draft</div>
        <div class="chip-wrap" id="cmpGaps"></div>
        <div class="helper-note" id="cmpWordGaps"></div>
      </div>
    `;

    const paintCmp = () => {
      state.comparator.myTitle = document.getElementById("cmpMyTitle").value;
      state.comparator.myTags = document.getElementById("cmpMyTags").value;
      state.comparator.theirTitle = document.getElementById("cmpTheirTitle").value;
      state.comparator.theirTags = document.getElementById("cmpTheirTags").value;
      saveState();

      const mineTokens = new Set(`${state.comparator.myTitle} ${state.comparator.myTags}`.toLowerCase().match(/[a-z0-9]{3,}/g) || []);
      const theirTags = state.comparator.theirTags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
      const missingTags = theirTags.filter((tag) => !tag.split(/\s+/).every((w) => mineTokens.has(w)));

      const theirTitleWords = [...new Set((state.comparator.theirTitle.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter((w) => !mineTokens.has(w)))];

      document.getElementById("cmpGaps").innerHTML = missingTags.length
        ? missingTags.map((t) => `<span class="chip ok">+ ${t}</span>`).join("")
        : `<span class="helper-note">No missing competitor tags detected.</span>`;
      document.getElementById("cmpWordGaps").textContent = theirTitleWords.length
        ? `Notable title words in competitor listing: ${theirTitleWords.slice(0, 10).join(", ")}`
        : "";
    };

    ["cmpMyTitle", "cmpMyTags", "cmpTheirTitle", "cmpTheirTags"].forEach((id) => {
      document.getElementById(id).addEventListener("input", paintCmp);
    });
    document.getElementById("cmpPresetBtn").addEventListener("click", () => {
      state.comparator = {
        myTitle: "Minimalist Budget Spreadsheet Google Sheets Template",
        myTags: "budget spreadsheet, google sheets, budget template, expense tracker",
        theirTitle: "Monthly Budget Spreadsheet Google Sheets & Excel Paycheck Tracker",
        theirTags: "budget spreadsheet, paycheck budget, savings tracker, personal finance, excel budget"
      };
      saveState();
      renderTool("comparator");
    });

    paintCmp();
    return;
  }

  if (toolKey === "audit") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-title">Listing SEO Checklist</div>
        <div class="field" style="margin-top:12px;"><label for="audTitle">Title (Target 60–140 chars)</label><input type="text" id="audTitle" maxlength="140" value="${state.audit.title}" /></div>
        <div class="field"><label for="audTags">Tags (Comma-separated, target 13 tags &le;20 chars)</label><textarea id="audTags" rows="2">${state.audit.tags}</textarea></div>
        <div class="field"><label for="audDesc">Opening Description (Target 100+ chars)</label><textarea id="audDesc" rows="3">${state.audit.desc}</textarea></div>
        <div class="metric-box"><div class="metric-label">Audit Score</div><div class="metric-value" id="audScore">0 / 100</div></div>
        <ul class="audit-list" id="audList"></ul>
      </div>
    `;

    const paintAudit = () => {
      state.audit.title = document.getElementById("audTitle").value;
      state.audit.tags = document.getElementById("audTags").value;
      state.audit.desc = document.getElementById("audDesc").value;
      saveState();

      const tLen = state.audit.title.trim().length;
      const tArr = state.audit.tags.split(",").map((s) => s.trim()).filter(Boolean);
      const dLen = state.audit.desc.trim().length;
      const allUnder20 = tArr.length > 0 && tArr.every((t) => t.length <= 20);

      const checks = [
        { label: `Title length (${tLen}/140 chars — aim for 60+)`, pass: tLen >= 60 && tLen <= 140 },
        { label: `Tag count (${tArr.length}/13 tags)`, pass: tArr.length === 13 },
        { label: "All entered tags are 20 characters or fewer", pass: allUnder20 },
        { label: `Opening description length (${dLen} chars — aim for 100+)`, pass: dLen >= 100 }
      ];

      const score = checks.filter((c) => c.pass).length * 25;
      document.getElementById("audScore").textContent = `${score} / 100`;
      document.getElementById("audList").innerHTML = checks
        .map((c) => `<li><span>${c.label}</span><span class="${c.pass ? "badge-pass" : "badge-fix"}">${c.pass ? "PASS" : "IMPROVE"}</span></li>`)
        .join("");
    };

    ["audTitle", "audTags", "audDesc"].forEach((id) => document.getElementById(id).addEventListener("input", paintAudit));
    paintAudit();
    return;
  }

  if (toolKey === "builder") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-title">Title &amp; Product Description Builder</div>
        <div class="grid-2" style="margin-top:12px;">
          <div class="field"><label for="bMain">Primary Keyword</label><input type="text" id="bMain" value="${state.builder.mainKw}" /></div>
          <div class="field"><label for="bSub">Secondary Phrase</label><input type="text" id="bSub" value="${state.builder.subKw}" /></div>
          <div class="field"><label for="bInc">Key Highlights (Comma-separated)</label><input type="text" id="bInc" value="${state.builder.includes}" /></div>
          <div class="field">
            <label for="bDel">Fulfillment Type</label>
            <select id="bDel">
              <option value="digital" ${state.builder.delivery === "digital" ? "selected" : ""}>Digital Download</option>
              <option value="physical" ${state.builder.delivery === "physical" ? "selected" : ""}>Physical / Made-to-Order</option>
            </select>
          </div>
        </div>
        <div class="card-title">Generated Title (<span id="bTitleCount">0</span>/140)</div>
        <div class="output-box" id="bTitleOut"></div>
        <div class="btn-row"><button class="btn btn-primary btn-sm" id="copyBTitle">Copy Title</button></div>

        <div class="card-title" style="margin-top:16px;">Generated Description</div>
        <div class="output-box" id="bDescOut"></div>
        <div class="btn-row"><button class="btn btn-primary btn-sm" id="copyBDesc">Copy Description</button></div>
      </div>
    `;

    const paintBuilder = () => {
      state.builder.mainKw = document.getElementById("bMain").value.trim();
      state.builder.subKw = document.getElementById("bSub").value.trim();
      state.builder.includes = document.getElementById("bInc").value.trim();
      state.builder.delivery = document.getElementById("bDel").value;
      saveState();

      const suffix = state.builder.delivery === "digital" ? "Instant Digital Download" : "Handmade Gift";
      const title = [state.builder.mainKw, state.builder.subKw, suffix].filter(Boolean).join(" | ").slice(0, 140);
      document.getElementById("bTitleOut").textContent = title;
      document.getElementById("bTitleCount").textContent = String(title.length);

      const bullets = state.builder.includes
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => `- ${s}`)
        .join("\n") || "- Ready to use right away";

      const deliveryText = state.builder.delivery === "digital"
        ? "HOW TO ACCESS YOUR FILES:\n1. Complete checkout on Etsy.\n2. Download your files directly from Purchases & Reviews.\n3. Open and start using immediately."
        : "SHIPPING & CARE:\n- Prepared carefully after your order is placed.\n- Tracking details are shared as soon as your package ships.";

      const desc = `${state.builder.mainKw || "Listing Overview"}\n${state.builder.subKw ? state.builder.subKw + "\n" : ""}\nWHAT'S INCLUDED:\n${bullets}\n\n${deliveryText}\n\nQuestions? Send a message anytime and we will be glad to help.`;
      document.getElementById("bDescOut").textContent = desc;
    };

    ["bMain", "bSub", "bInc", "bDel"].forEach((id) => {
      document.getElementById(id).addEventListener("input", paintBuilder);
      document.getElementById(id).addEventListener("change", paintBuilder);
    });
    document.getElementById("copyBTitle").addEventListener("click", () => copyVal(document.getElementById("bTitleOut").textContent, "Title copied"));
    document.getElementById("copyBDesc").addEventListener("click", () => copyVal(document.getElementById("bDescOut").textContent, "Description copied"));

    paintBuilder();
    return;
  }

  if (toolKey === "shopkit") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-title">Shop Name Ideas &amp; Policy Templates</div>
        <div class="grid-2" style="margin-top:12px;">
          <div class="field"><label for="sNiche">Core Word / Niche</label><input type="text" id="sNiche" value="${state.shopkit.niche}" /></div>
          <div class="field">
            <label for="sType">Shop Model</label>
            <select id="sType">
              <option value="digital" ${state.shopkit.type === "digital" ? "selected" : ""}>Digital Templates / Downloads</option>
              <option value="physical" ${state.shopkit.type === "physical" ? "selected" : ""}>Physical / Handmade / POD</option>
            </select>
          </div>
        </div>
        <div class="card-title">Shop Name Ideas (Max 20 Chars, No Spaces)</div>
        <div class="chip-wrap" id="shopNamesWrap"></div>
        <div class="card-title" style="margin-top:16px;">Policy Template</div>
        <div class="output-box" id="shopPolicyBox"></div>
        <div class="btn-row"><button class="btn btn-primary btn-sm" id="copyPolicyBtn">Copy Policy</button></div>
      </div>
    `;

    const paintShop = () => {
      state.shopkit.niche = document.getElementById("sNiche").value;
      state.shopkit.type = document.getElementById("sType").value;
      saveState();

      const base = (state.shopkit.niche.replace(/[^a-zA-Z0-9]/g, "") || "Studio");
      const prefixes = ["The", "Craft", "Pure", "Smart", "Cozy", "Nova"];
      const suffixes = ["Co", "Hub", "Lab", "Works", "Space", "Forge"];
      const names = prefixes.map((p, i) => `${p}${base}${suffixes[i]}`.slice(0, 20));

      document.getElementById("shopNamesWrap").innerHTML = names
        .map((n) => `<span class="chip ok">${n} <span>(${n.length}/20)</span></span>`)
        .join("");

      document.getElementById("shopPolicyBox").textContent = state.shopkit.type === "digital"
        ? "DIGITAL DOWNLOAD POLICY:\n- Because digital files are delivered immediately, sales are final once downloaded.\n- Reach out via Etsy messages if you need help opening or using your file."
        : "RETURNS & EXCHANGES POLICY:\n- Contact us within 7 days of delivery if an item arrives damaged or incorrect.\n- Custom or personalized items cannot be returned unless defective.";
    };

    document.getElementById("sNiche").addEventListener("input", paintShop);
    document.getElementById("sType").addEventListener("change", paintShop);
    document.getElementById("copyPolicyBtn").addEventListener("click", () => copyVal(document.getElementById("shopPolicyBox").textContent, "Policy copied"));

    paintShop();
    return;
  }

  if (toolKey === "profit") {
    mount.innerHTML = `
      <div class="card">
        <div class="card-title">Fee, Profit &amp; Ads Bid Estimator</div>
        <div class="grid-3" style="margin-top:12px;">
          <div class="field"><label for="pPrice">Sale Price ($)</label><input type="number" step="0.01" id="pPrice" value="${state.profit.price}" /></div>
          <div class="field"><label for="pShipIn">Shipping Charged ($)</label><input type="number" step="0.01" id="pShipIn" value="${state.profit.shipCharged}" /></div>
          <div class="field"><label for="pCogs">Item / Material Cost ($)</label><input type="number" step="0.01" id="pCogs" value="${state.profit.cogs}" /></div>
          <div class="field"><label for="pShipOut">Actual Shipping Cost ($)</label><input type="number" step="0.01" id="pShipOut" value="${state.profit.shipCost}" /></div>
          <div class="field"><label for="pConv">Conversion Rate (%)</label><input type="number" step="0.1" id="pConv" value="${state.profit.convRate}" /></div>
          <div class="field">
            <label for="pOffsite">Offsite Ads Rate</label>
            <select id="pOffsite">
              <option value="0" ${Number(state.profit.offsite) === 0 ? "selected" : ""}>0% (None)</option>
              <option value="0.15" ${Number(state.profit.offsite) === 0.15 ? "selected" : ""}>15% (Standard)</option>
              <option value="0.12" ${Number(state.profit.offsite) === 0.12 ? "selected" : ""}>12% (High Volume)</option>
            </select>
          </div>
        </div>
        <div class="grid-3">
          <div class="metric-box"><div class="metric-label">Estimated Etsy Fees</div><div class="metric-value" id="mFees">$0.00</div></div>
          <div class="metric-box"><div class="metric-label">Profit Before Ads</div><div class="metric-value" id="mProfit">$0.00</div></div>
          <div class="metric-box"><div class="metric-label">Max CPC / Break-Even ROAS</div><div class="metric-value" id="mCpc">$0.00 / 0.0x</div></div>
        </div>
        <div class="helper-note">Estimate uses $0.20 listing fee + 6.5% transaction fee + (3% + $0.25) payment processing + optional offsite ads.</div>
      </div>
    `;

    const paintProfit = () => {
      state.profit.price = parseFloat(document.getElementById("pPrice").value) || 0;
      state.profit.shipCharged = parseFloat(document.getElementById("pShipIn").value) || 0;
      state.profit.cogs = parseFloat(document.getElementById("pCogs").value) || 0;
      state.profit.shipCost = parseFloat(document.getElementById("pShipOut").value) || 0;
      state.profit.convRate = parseFloat(document.getElementById("pConv").value) || 0;
      state.profit.offsite = parseFloat(document.getElementById("pOffsite").value) || 0;
      saveState();

      const rev = state.profit.price + state.profit.shipCharged;
      const fees = 0.2 + rev * 0.065 + (rev * 0.03 + 0.25) + rev * state.profit.offsite;
      const netBeforeAds = rev - fees - state.profit.cogs - state.profit.shipCost;
      const maxCpc = netBeforeAds > 0 && state.profit.convRate > 0 ? netBeforeAds * (state.profit.convRate / 100) : 0;
      const beRoas = netBeforeAds > 0 ? (rev / netBeforeAds).toFixed(1) : "0.0";

      document.getElementById("mFees").textContent = `$${fees.toFixed(2)}`;
      const pEl = document.getElementById("mProfit");
      pEl.textContent = `$${netBeforeAds.toFixed(2)}`;
      pEl.style.color = netBeforeAds >= 0 ? "var(--success-text)" : "var(--err-text)";
      document.getElementById("mCpc").textContent = `$${maxCpc.toFixed(2)} / ${beRoas}x`;
    };

    ["pPrice", "pShipIn", "pCogs", "pShipOut", "pConv", "pOffsite"].forEach((id) => {
      document.getElementById(id).addEventListener("input", paintProfit);
      document.getElementById(id).addEventListener("change", paintProfit);
    });
    paintProfit();
  }
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => setActiveTool(btn.dataset.tool));
});

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("resetBtn").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
});

loadState();
setActiveTool(state.activeTool || "tags");
