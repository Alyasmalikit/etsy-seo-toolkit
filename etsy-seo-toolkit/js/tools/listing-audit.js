window.RankCraftTools.renderListingAudit = function (state, saveState, container) {
  const { escapeHtml } = window.RankCraftHelpers;
  const audit = state.listingAudit;

  function evaluateListing() {
    const title = audit.title.trim();
    const tags = audit.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    const lead = audit.descriptionLead.trim().toLowerCase();

    let score = 0;
    const feedback = [];

    // 1. Title length (25 pts)
    if (title.length >= 90 && title.length <= 140) {
      score += 25;
      feedback.push({ ok: true, text: `Title length is strong (${title.length}/140 chars).` });
    } else if (title.length >= 50) {
      score += 15;
      feedback.push({ ok: false, text: `Title is ${title.length}/140 chars. Aim for 90-140 characters to cover more search phrases.` });
    } else {
      score += 6;
      feedback.push({ ok: false, text: `Title is short (${title.length}/140 chars). Expand with relevant buyer terms.` });
    }

    // 2. Tag count and length (25 pts)
    const validLenTags = tags.filter((t) => t.length <= 20);
    if (tags.length === 13 && validLenTags.length === 13) {
      score += 25;
      feedback.push({ ok: true, text: "All 13 tag slots are used and within Etsy's 20-character limit." });
    } else {
      score += Math.min(20, tags.length * 1.5);
      feedback.push({ ok: false, text: `Using ${tags.length}/13 tags (${validLenTags.length} within 20 chars). Fill all 13 slots with concise multi-word tags.` });
    }

    // 3. Title-to-tag alignment (30 pts)
    const lowerTitle = title.toLowerCase();
    const matchedTags = tags.filter((t) => lowerTitle.includes(t));
    const matchRatio = tags.length ? matchedTags.length / Math.min(tags.length, 6) : 0;
    const alignPts = Math.min(30, Math.round(matchRatio * 30));
    score += alignPts;
    feedback.push({
      ok: matchedTags.length >= 3,
      text: `${matchedTags.length} tag phrases match directly inside your listing title.`
    });

    // 4. Description lead (20 pts)
    const firstTagWords = (tags[0] || "").split(" ").filter((w) => w.length > 3);
    const hasLeadMatch = firstTagWords.some((w) => lead.includes(w));
    if (lead.length >= 60 && hasLeadMatch) {
      score += 20;
      feedback.push({ ok: true, text: "Opening description aligns with your core topic." });
    } else {
      score += 8;
      feedback.push({ ok: false, text: "Include your main topic clearly in the first 160 characters of your description." });
    }

    const total = Math.min(100, Math.round(score));
    const grade = total >= 85 ? "A" : total >= 70 ? "B" : total >= 55 ? "C" : "D";
    return { total, grade, feedback };
  }

  const result = evaluateListing();

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h2>Listing Details</h2>
        <div class="field">
          <label for="audit-title">Listing Title (${audit.title.length}/140)</label>
          <input id="audit-title" type="text" maxlength="140" value="${escapeHtml(audit.title)}" />
        </div>
        <div class="field">
          <label for="audit-tags">Tags (comma-separated)</label>
          <textarea id="audit-tags">${escapeHtml(audit.tags)}</textarea>
        </div>
        <div class="field">
          <label for="audit-lead">First ~160 Chars of Description</label>
          <textarea id="audit-lead">${escapeHtml(audit.descriptionLead)}</textarea>
        </div>
        <button type="button" class="btn btn-primary" id="run-audit-btn">Score Listing</button>
      </div>

      <div class="card">
        <h2>SEO Score: <span class="score-pill ${result.total >= 70 ? "tag-ok" : "tag-warn"}">${result.total}/100 (Grade ${result.grade})</span></h2>
        <ul class="clean-list" style="margin-top:14px;">
          ${result.feedback
            .map(
              (item) =>
                `<li><span class="tag-chip ${item.ok ? "tag-ok" : "tag-warn"}" style="padding:2px 8px;font-size:0.78rem;">${item.ok ? "PASS" : "IMPROVE"}</span> ${escapeHtml(item.text)}</li>`
            )
            .join("")}
        </ul>
      </div>
    </div>
  `;

  container.querySelector("#run-audit-btn").addEventListener("click", () => {
    audit.title = container.querySelector("#audit-title").value;
    audit.tags = container.querySelector("#audit-tags").value;
    audit.descriptionLead = container.querySelector("#audit-lead").value;
    saveState();
    window.RankCraftTools.renderListingAudit(state, saveState, container);
  });
};
