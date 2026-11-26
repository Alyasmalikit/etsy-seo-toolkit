window.RankCraftTools.renderKeywordFinder = function (state, saveState, container) {
  const { escapeHtml, copyText } = window.RankCraftHelpers;
  const kw = state.keywordFinder;

  function linesToList(text) {
    return text
      .split(/\n|,/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }

  const listA = linesToList(kw.colA);
  const listB = linesToList(kw.colB);
  const listC = linesToList(kw.colC);
  const compTags = linesToList(kw.competitorTags);

  const combos = [];
  listA.forEach((a) => {
    listB.forEach((b) => {
      const pair = `${a} ${b}`.trim();
      if (pair.length <= 20) combos.push(pair);
    });
    listC.forEach((c) => {
      const pair = `${a} ${c}`.trim();
      if (pair.length <= 20) combos.push(pair);
    });
  });

  const uniqueCombos = [...new Set(combos)].slice(0, 30);
  const gapTags = compTags.filter((tag) => !uniqueCombos.some((c) => c.includes(tag) || tag.includes(c)));

  container.innerHTML = `
    <div class="grid-3">
      <div class="card">
        <div class="field">
          <label for="col-a">Core Niche (1 per line)</label>
          <textarea id="col-a">${escapeHtml(kw.colA)}</textarea>
        </div>
      </div>
      <div class="card">
        <div class="field">
          <label for="col-b">Format / Style (1 per line)</label>
          <textarea id="col-b">${escapeHtml(kw.colB)}</textarea>
        </div>
      </div>
      <div class="card">
        <div class="field">
          <label for="col-c">Buyer / Occasion (1 per line)</label>
          <textarea id="col-c">${escapeHtml(kw.colC)}</textarea>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h2>Tag-Ready Combinations (<= 20 chars)</h2>
        <div class="tag-list">
          ${uniqueCombos.map((item) => `<span class="tag-chip tag-ok">${escapeHtml(item)} (${item.length})</span>`).join("") || "<p class='muted'>Add items to combine.</p>"}
        </div>
        <div class="row-actions" style="margin-top:14px;">
          <button type="button" class="btn btn-primary" id="update-combos-btn">Generate Combinations</button>
          <button type="button" class="btn btn-secondary" id="copy-combos-btn">Copy All</button>
        </div>
      </div>

      <div class="card">
        <h2>Competitor Keyword Gap</h2>
        <div class="field">
          <label for="comp-tags">Paste Competitor Tags (comma or line separated)</label>
          <textarea id="comp-tags">${escapeHtml(kw.competitorTags)}</textarea>
        </div>
        <p class="muted">Terms found in competitor tags not yet in your generated list:</p>
        <div class="tag-list">
          ${gapTags.map((g) => `<span class="tag-chip tag-warn">${escapeHtml(g)}</span>`).join("") || "<span class='muted'>No gaps detected.</span>"}
        </div>
      </div>
    </div>
  `;

  container.querySelector("#update-combos-btn").addEventListener("click", () => {
    kw.colA = container.querySelector("#col-a").value;
    kw.colB = container.querySelector("#col-b").value;
    kw.colC = container.querySelector("#col-c").value;
    kw.competitorTags = container.querySelector("#comp-tags").value;
    saveState();
    window.RankCraftTools.renderKeywordFinder(state, saveState, container);
  });

  container.querySelector("#copy-combos-btn").addEventListener("click", (e) => {
    copyText(uniqueCombos.join(", "), e.currentTarget);
  });
};
