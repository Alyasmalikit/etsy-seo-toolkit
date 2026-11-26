window.RankCraftTools.renderTagOptimizer = function (state, saveState, container) {
  const { escapeHtml, copyText } = window.RankCraftHelpers;
  const data = state.tagOptimizer;

  function buildSuggestedTags(seed, modifiersText) {
    const cleanSeed = seed.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const mods = modifiersText
      .split(",")
      .map((m) => m.trim().toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim())
      .filter(Boolean);

    const candidates = [];
    if (cleanSeed) candidates.push(cleanSeed);

    const seedWords = cleanSeed.split(" ").filter(Boolean);
    if (seedWords.length >= 2) {
      candidates.push(seedWords.slice(-2).join(" "));
      candidates.push(seedWords.slice(0, 2).join(" "));
    }

    mods.forEach((mod) => {
      if (cleanSeed) {
        candidates.push(`${mod} ${cleanSeed}`);
        candidates.push(`${cleanSeed} ${mod}`);
      }
      if (seedWords.length >= 2) {
        candidates.push(`${seedWords.slice(-2).join(" ")} ${mod}`);
      }
      candidates.push(mod);
    });

    const unique = [];
    const seen = new Set();
    for (const item of candidates) {
      const trimmed = item.slice(0, 20).trim();
      if (!trimmed || trimmed.split(" ").length < 2) continue;
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        unique.push(trimmed);
      }
      if (unique.length === 13) break;
    }
    return unique;
  }

  if (!Array.isArray(data.tags) || data.tags.length === 0) {
    data.tags = buildSuggestedTags(data.seed, data.modifiers);
    saveState();
  }

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h2>Tag Generator Inputs</h2>
        <div class="field">
          <label for="tag-seed">Primary Seed Phrase</label>
          <input id="tag-seed" type="text" value="${escapeHtml(data.seed)}" />
        </div>
        <div class="field">
          <label for="tag-mods">Modifiers / Formats (comma-separated)</label>
          <textarea id="tag-mods">${escapeHtml(data.modifiers)}</textarea>
        </div>
        <div class="field">
          <label for="custom-tag-input">Add Custom Tag (max 20 chars)</label>
          <input id="custom-tag-input" type="text" maxlength="20" placeholder="e.g. minimalist planner" />
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-primary" id="generate-tags-btn">Auto-Fill 13 Tags</button>
          <button type="button" class="btn btn-secondary" id="add-custom-tag-btn">Add Tag</button>
        </div>
      </div>

      <div class="card">
        <h2>Your Etsy Tags (${data.tags.length}/13)</h2>
        <p class="muted">Etsy allows up to 13 tags and strictly enforces 20 characters per tag.</p>
        <div class="tag-list" id="tag-chips"></div>
        <div class="row-actions" style="margin-top:16px;">
          <button type="button" class="btn btn-secondary" id="copy-tags-btn">Copy All (Comma-Separated)</button>
        </div>
      </div>
    </div>
  `;

  const chipsEl = container.querySelector("#tag-chips");
  data.tags.forEach((tag, idx) => {
    const len = tag.length;
    const cls = len <= 20 && len >= 6 ? "tag-ok" : len <= 20 ? "tag-warn" : "tag-bad";
    const chip = document.createElement("span");
    chip.className = `tag-chip ${cls}`;
    chip.innerHTML = `${escapeHtml(tag)} <strong>(${len}/20)</strong> <button type="button" class="btn btn-ghost btn-sm" data-idx="${idx}" aria-label="Remove tag">x</button>`;
    chip.querySelector("button").addEventListener("click", () => {
      data.tags.splice(idx, 1);
      saveState();
      window.RankCraftTools.renderTagOptimizer(state, saveState, container);
    });
    chipsEl.appendChild(chip);
  });

  container.querySelector("#generate-tags-btn").addEventListener("click", () => {
    data.seed = container.querySelector("#tag-seed").value;
    data.modifiers = container.querySelector("#tag-mods").value;
    data.tags = buildSuggestedTags(data.seed, data.modifiers);
    saveState();
    window.RankCraftTools.renderTagOptimizer(state, saveState, container);
  });

  container.querySelector("#add-custom-tag-btn").addEventListener("click", () => {
    const input = container.querySelector("#custom-tag-input");
    const val = input.value.trim().toLowerCase();
    if (!val) return;
    if (data.tags.length >= 13) data.tags.pop();
    data.tags.push(val.slice(0, 20));
    input.value = "";
    saveState();
    window.RankCraftTools.renderTagOptimizer(state, saveState, container);
  });

  container.querySelector("#copy-tags-btn").addEventListener("click", (e) => {
    copyText(data.tags.join(", "), e.currentTarget);
  });
};
