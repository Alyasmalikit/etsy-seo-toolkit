window.RankCraftTools.renderProfitCalc = function (state, saveState, container) {
  const { escapeHtml } = window.RankCraftHelpers;
  const p = state.profitCalc;

  const orderTotal = Number(p.price || 0) + Number(p.shipping || 0);
  const listingFee = 0.2;
  const transactionFee = orderTotal * 0.065;
  const paymentFee = orderTotal * (Number(p.processingRate || 0) / 100) + Number(p.processingFixed || 0);
  const offsiteFee = orderTotal * (Number(p.offsiteAdRate || 0) / 100);
  const totalFees = listingFee + transactionFee + paymentFee + offsiteFee;
  const netProfit = orderTotal - totalFees - Number(p.cost || 0);
  const marginPct = orderTotal > 0 ? (netProfit / orderTotal) * 100 : 0;

  const cpc = Number(p.conversionsFromAds || 0) > 0
    ? Number(p.monthlyAdSpend || 0) / Number(p.conversionsFromAds || 1)
    : 0;
  const breakEvenRoas = netProfit > 0 ? orderTotal / netProfit : 0;

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h2>Pricing & Fee Inputs (USD)</h2>
        <div class="grid-2">
          <div class="field">
            <label for="calc-price">Item Price ($)</label>
            <input id="calc-price" type="number" step="0.01" value="${escapeHtml(p.price)}" />
          </div>
          <div class="field">
            <label for="calc-shipping">Shipping Charged ($)</label>
            <input id="calc-shipping" type="number" step="0.01" value="${escapeHtml(p.shipping)}" />
          </div>
          <div class="field">
            <label for="calc-cost">Item / COGS Cost ($)</label>
            <input id="calc-cost" type="number" step="0.01" value="${escapeHtml(p.cost)}" />
          </div>
          <div class="field">
            <label for="calc-offsite">Offsite Ads (%)</label>
            <select id="calc-offsite">
              <option value="0" ${Number(p.offsiteAdRate) === 0 ? "selected" : ""}>0% (None)</option>
              <option value="12" ${Number(p.offsiteAdRate) === 12 ? "selected" : ""}>12% (High-volume shop)</option>
              <option value="15" ${Number(p.offsiteAdRate) === 15 ? "selected" : ""}>15% (Standard)</option>
            </select>
          </div>
          <div class="field">
            <label for="calc-proc-pct">Payment Processing (%)</label>
            <input id="calc-proc-pct" type="number" step="0.1" value="${escapeHtml(p.processingRate)}" />
          </div>
          <div class="field">
            <label for="calc-proc-fix">Payment Processing Fixed ($)</label>
            <input id="calc-proc-fix" type="number" step="0.01" value="${escapeHtml(p.processingFixed)}" />
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="calc-run-btn">Calculate Profit</button>
      </div>

      <div class="card">
        <h2>Per-Order Breakdown</h2>
        <div class="grid-3">
          <div class="stat-box">
            <div class="muted">Etsy Fees</div>
            <div class="stat-value">$${totalFees.toFixed(2)}</div>
          </div>
          <div class="stat-box">
            <div class="muted">Net Profit</div>
            <div class="stat-value">$${netProfit.toFixed(2)}</div>
          </div>
          <div class="stat-box">
            <div class="muted">Net Margin</div>
            <div class="stat-value">${marginPct.toFixed(1)}%</div>
          </div>
        </div>

        <ul class="clean-list" style="margin-top:16px;">
          <li><strong>Listing Fee:</strong> $${listingFee.toFixed(2)}</li>
          <li><strong>Transaction Fee (6.5%):</strong> $${transactionFee.toFixed(2)}</li>
          <li><strong>Payment Processing:</strong> $${paymentFee.toFixed(2)}</li>
          <li><strong>Offsite Ads Fee:</strong> $${offsiteFee.toFixed(2)}</li>
          <li><strong>Est. Cost Per Order (Ads):</strong> $${cpc.toFixed(2)}</li>
          <li><strong>Break-Even ROAS:</strong> ${breakEvenRoas > 0 ? breakEvenRoas.toFixed(2) + "x" : "N/A"}</li>
        </ul>
      </div>
    </div>
  `;

  container.querySelector("#calc-run-btn").addEventListener("click", () => {
    p.price = parseFloat(container.querySelector("#calc-price").value) || 0;
    p.shipping = parseFloat(container.querySelector("#calc-shipping").value) || 0;
    p.cost = parseFloat(container.querySelector("#calc-cost").value) || 0;
    p.offsiteAdRate = parseFloat(container.querySelector("#calc-offsite").value) || 0;
    p.processingRate = parseFloat(container.querySelector("#calc-proc-pct").value) || 0;
    p.processingFixed = parseFloat(container.querySelector("#calc-proc-fix").value) || 0;
    saveState();
    window.RankCraftTools.renderProfitCalc(state, saveState, container);
  });
};
