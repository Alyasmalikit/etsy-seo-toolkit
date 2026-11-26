window.RankCraftTools.renderCopyBuilder = function (state, saveState, container) {
  const { escapeHtml, copyText } = window.RankCraftHelpers;
  const cb = state.copyBuilder;

  const topKws = cb.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  const primaryKw = topKws[0] || cb.productName;
  const secondaryKw = topKws[1] || "Planner Template";
  const titleDraft = `${cb.productName} | ${primaryKw} | ${secondaryKw}`.slice(0, 140);

  const bullets = cb.features
    .split("\n")
    .map((f) => f.trim())
    .filter(Boolean)
    .map((f) => `- ${f}`)
    .join("\n");

  const deliveryNote = cb.isDigital
    ? "HOW INSTANT DOWNLOAD WORKS\nAfter checkout, download your files directly from your Etsy Purchases page—no physical item is shipped."
    : "SHIPPING & ORDER INFO\nCarefully packaged and dispatched with tracking.";

  const descriptionDraft = `${primaryKw.toUpperCase()} — ${cb.productName} designed for ${cb.audience}.\n\nWHAT IS INCLUDED\n${bullets}\n\n${deliveryNote}`;

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h2>Product Details</h2>
        <div class="field">
          <label for="cb-name">Product Name</label>
          <input id="cb-name" type="text" value="${escapeHtml(cb.productName)}" />
        </div>
        <div class="field">
          <label for="cb-kws">Target Keywords (comma-separated)</label>
          <input id="cb-kws" type="text" value="${escapeHtml(cb.keywords)}" />
        </div>
        <div class="field">
          <label for="cb-audience">Target Buyer</label>
          <input id="cb-audience" type="text" value="${escapeHtml(cb.audience)}" />
        </div>
        <div class="field">
          <label for="cb-features">Key Features (1 per line)</label>
          <textarea id="cb-features">${escapeHtml(cb.features)}</textarea>
        </div>
        <div class="field">
          <label><input id="cb-digital" type="checkbox" ${cb.isDigital ? "checked" : ""} /> Digital Download Product</label>
        </div>
        <button type="button" class="btn btn-primary" id="cb-build-btn">Build Listing Copy</button>
      </div>

      <div class="card">
        <h2>Generated Title (${titleDraft.length}/140)</h2>
        <div class="output-box" id="cb-title-out">${escapeHtml(titleDraft)}</div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="copy-title-btn">Copy Title</button>
        </div>

        <h2 style="margin-top:18px;">Generated Description</h2>
        <div class="output-box" id="cb-desc-out">${escapeHtml(descriptionDraft)}</div>
        <div class="row-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="copy-desc-btn">Copy Description</button>
        </div>
      </div>
    </div>
  `;

  container.querySelector("#cb-build-btn").addEventListener("click", () => {
    cb.productName = container.querySelector("#cb-name").value;
    cb.keywords = container.querySelector("#cb-kws").value;
    cb.audience = container.querySelector("#cb-audience").value;
    cb.features = container.querySelector("#cb-features").value;
    cb.isDigital = container.querySelector("#cb-digital").checked;
    saveState();
    window.RankCraftTools.renderCopyBuilder(state, saveState, container);
  });

  container.querySelector("#copy-title-btn").addEventListener("click", (e) => {
    copyText(titleDraft, e.currentTarget);
  });

  container.querySelector("#copy-desc-btn").addEventListener("click", (e) => {
    copyText(descriptionDraft, e.currentTarget);
  });
};
