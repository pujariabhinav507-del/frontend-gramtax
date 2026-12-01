/* ==========================================================================
   GramTax — Admin Console Controller
   Sections: Overview, Properties, Tax Rates, Payments, Reminders, Reports
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const session = GramTax.getSession();
  if (!session || session.role !== 'admin') {
    window.location.href = 'admin-login.html';
    return;
  }

  let activeTab = 'overview';

  const TAB_TITLES = {
    'overview': 'Overview',
    'properties': 'Properties Registry',
    'tax-rates': 'Tax Rates Configuration',
    'payments': 'Payments Ledger',
    'reminders': 'Digital Media Reminders',
    'reports': 'Collection Reports'
  };

  function getCurrentAdmin(state) {
    return state.admins.find(a => a.id === session.userId) || state.admins[0];
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.portal-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.sidebar-link[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    const target = document.getElementById(`sec-${tabName}`);
    if (target) target.classList.add('active');
    document.getElementById('adminPageTitle').textContent = TAB_TITLES[tabName] || 'Admin Console';

    document.getElementById('portalSidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');

    renderAll();
  }

  function renderHeaderAndBadges(state) {
    const admin = getCurrentAdmin(state);
    document.getElementById('adminUserName').textContent = admin.name;
    document.getElementById('adminUserRole').textContent = admin.role;
    document.getElementById('adminAvatar').textContent = admin.name.charAt(0).toUpperCase();
    document.getElementById('adminPanchayatMeta').textContent = `${state.panchayatName} • ${state.financialYear}`;

    const unpaidCount = state.properties.filter(p => p.status !== 'Paid').length;
    const badge = document.getElementById('adminUnpaidBadge');
    badge.textContent = unpaidCount;
    badge.style.display = unpaidCount > 0 ? 'inline-block' : 'none';
  }

  function renderOverview(state) {
    const fyPayments = state.payments.filter(p => p.financialYear === state.financialYear);
    const totalCollected = fyPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const pendingDues = state.properties
      .filter(p => p.status !== 'Paid')
      .reduce((sum, p) => sum + GramTax.calculatePropertyTax(p, state).netPayable, 0);
    const paidProps = state.properties.filter(p => p.status === 'Paid').length;
    const collectionRate = state.properties.length ? Math.round((paidProps / state.properties.length) * 100) : 0;

    document.getElementById('adminKpiGrid').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Collected (${GramTax.escapeHTML(state.financialYear)})</span>
          <span class="kpi-icon" style="background:var(--success-bg);color:var(--success);"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></span>
        </div>
        <div class="kpi-value">${GramTax.formatINR(totalCollected)}</div>
        <div class="kpi-sub">${fyPayments.length} verified digital transactions</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Pending / Overdue Dues</span>
          <span class="kpi-icon" style="background:var(--danger-bg);color:var(--danger);"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></span>
        </div>
        <div class="kpi-value">${GramTax.formatINR(pendingDues)}</div>
        <div class="kpi-sub">${state.properties.length - paidProps} properties pending</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Collection Progress</span>
          <span class="kpi-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/></svg></span>
        </div>
        <div class="kpi-value">${collectionRate}%</div>
        <div class="kpi-sub">${paidProps} of ${state.properties.length} properties paid</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Registered Properties</span>
          <span class="kpi-icon" style="background:var(--info-bg);color:var(--info);"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg></span>
        </div>
        <div class="kpi-value">${state.properties.length}</div>
        <div class="kpi-sub">Across 4 Panchayat Wards</div>
      </div>
    `;

    // Ward-wise chart
    const wards = ['Ward 1 - Gandhi Nagar', 'Ward 2 - Patel Chowk', 'Ward 3 - Lake View', 'Ward 4 - Market Road'];
    document.getElementById('wardCollectionChart').innerHTML = wards.map(w => {
      const wardProps = state.properties.filter(p => p.ward === w);
      const paid = wardProps.filter(p => p.status === 'Paid').length;
      const pct = wardProps.length ? Math.round((paid / wardProps.length) * 100) : 0;
      const wardSum = fyPayments.filter(p => p.ward === w).reduce((s, p) => s + Number(p.amount), 0);
      return `
        <div class="bar-row">
          <strong style="font-size:0.8rem;">${GramTax.escapeHTML(w.split(' - ')[0])}</strong>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
          <span style="text-align:right;font-weight:600;">${GramTax.formatINR(wardSum)} (${pct}%)</span>
        </div>
      `;
    }).join('');

    // Channel breakdown chart
    const channels = ['UPI / QR Code', 'WhatsApp Pay Link', 'CSC Digital Seva', 'Net Banking', 'Debit / Credit Card'];
    const totalAllPay = state.payments.reduce((s, p) => s + Number(p.amount), 0) || 1;
    document.getElementById('channelBreakdownChart').innerHTML = channels.map(ch => {
      const chSum = state.payments.filter(p => p.channel === ch).reduce((s, p) => s + Number(p.amount), 0);
      const pct = Math.round((chSum / totalAllPay) * 100);
      return `
        <div class="bar-row">
          <strong style="font-size:0.8rem;">${GramTax.escapeHTML(ch.split(' ')[0])}</strong>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#d97706,#f59e0b);"></div></div>
          <span style="text-align:right;font-weight:600;">${GramTax.formatINR(chSum)} (${pct}%)</span>
        </div>
      `;
    }).join('');

    // Recent payments table
    document.getElementById('overviewRecentPayments').innerHTML = state.payments.slice(0, 5).map(p => `
      <tr>
        <td><strong>${GramTax.escapeHTML(p.receiptId)}</strong></td>
        <td>${GramTax.escapeHTML(p.propertyId)}</td>
        <td>${GramTax.escapeHTML(p.ownerName)}</td>
        <td><span class="badge badge-info">${GramTax.escapeHTML(p.channel)}</span></td>
        <td>${GramTax.escapeHTML(p.date)}</td>
        <td><strong>${GramTax.formatINR(p.amount)}</strong></td>
        <td>${GramTax.getStatusBadge(p.status)}</td>
      </tr>
    `).join('');
  }

  function renderProperties(state) {
    const q = (document.getElementById('adminPropSearch').value || '').trim().toLowerCase();
    const ward = document.getElementById('adminPropWardFilter').value;
    const status = document.getElementById('adminPropStatusFilter').value;

    const filtered = state.properties.filter(p => {
      const mWard = ward === 'ALL' || p.ward === ward;
      const mStatus = status === 'ALL' || p.status === status;
      const mQ = !q || p.id.toLowerCase().includes(q) || p.ownerName.toLowerCase().includes(q) || p.address.toLowerCase().includes(q);
      return mWard && mStatus && mQ;
    });

    const tbody = document.getElementById('adminPropertiesBody');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--text-light);padding:24px;">No matching properties.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(p => {
      const calc = GramTax.calculatePropertyTax(p, state);
      return `
        <tr>
          <td><strong>${GramTax.escapeHTML(p.id)}</strong></td>
          <td>${GramTax.escapeHTML(p.ownerName)}<br><span style="font-size:0.76rem;color:var(--text-light);">${GramTax.escapeHTML(p.address)}</span></td>
          <td>${GramTax.escapeHTML(p.ward)}</td>
          <td>${GramTax.escapeHTML(p.rateCode)}</td>
          <td>${p.areaSqFt} sq.ft. (${p.floors}F)</td>
          <td><strong>${GramTax.formatINR(calc.annualTotal)}</strong></td>
          <td>${GramTax.getStatusBadge(p.status)}</td>
          <td>
            <select class="input prop-status-select" data-prop-id="${GramTax.escapeHTML(p.id)}" style="padding:5px 8px;font-size:0.8rem;width:110px;">
              <option value="Pending" ${p.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="Overdue" ${p.status === 'Overdue' ? 'selected' : ''}>Overdue</option>
              <option value="Paid" ${p.status === 'Paid' ? 'selected' : ''}>Paid</option>
            </select>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderTaxRates(state) {
    document.getElementById('taxRatesBody').innerHTML = state.taxRates.map(r => `
      <tr data-rate-id="${GramTax.escapeHTML(r.id)}">
        <td><strong>${GramTax.escapeHTML(r.type)}</strong></td>
        <td><span class="badge badge-neutral">${GramTax.escapeHTML(r.code)}</span></td>
        <td><input type="number" step="0.25" min="0.1" class="input rate-sqft" value="${r.ratePerSqFt}" style="width:100px;" /></td>
        <td><input type="number" step="1" min="0" class="input rate-sanitation" value="${r.sanitationCessPct}" style="width:90px;" /></td>
        <td><input type="number" step="10" min="0" class="input rate-water" value="${r.waterCessFlat}" style="width:100px;" /></td>
        <td><input type="number" step="0.5" min="0" class="input rate-rebate" value="${r.rebatePct}" style="width:90px;" /></td>
        <td><input type="number" step="0.5" min="0" class="input rate-penalty" value="${r.penaltyPctPerMonth}" style="width:90px;" /></td>
      </tr>
    `).join('');
  }

  function renderPayments(state) {
    const q = (document.getElementById('adminPaySearch').value || '').trim().toLowerCase();
    const ch = document.getElementById('adminPayChannelFilter').value;

    const filtered = state.payments.filter(p => {
      const mCh = ch === 'ALL' || p.channel === ch;
      const mQ = !q || p.receiptId.toLowerCase().includes(q) || p.propertyId.toLowerCase().includes(q) || p.ownerName.toLowerCase().includes(q);
      return mCh && mQ;
    });

    const tbody = document.getElementById('adminPaymentsBody');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-light);padding:24px;">No payment records match your filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(p => `
      <tr>
        <td><strong>${GramTax.escapeHTML(p.receiptId)}</strong></td>
        <td>${GramTax.escapeHTML(p.propertyId)}</td>
        <td>${GramTax.escapeHTML(p.ownerName)}</td>
        <td>${GramTax.escapeHTML(p.ward)}</td>
        <td><span class="badge badge-info">${GramTax.escapeHTML(p.channel)}</span></td>
        <td><code style="font-size:0.78rem;">${GramTax.escapeHTML(p.txnRef)}</code></td>
        <td>${GramTax.escapeHTML(p.date)}</td>
        <td><strong>${GramTax.formatINR(p.amount)}</strong></td>
        <td><button class="btn btn-outline btn-sm view-receipt-btn" data-receipt-id="${GramTax.escapeHTML(p.receiptId)}">View</button></td>
      </tr>
    `).join('');
  }

  function getReminderTargets(state, targetGroup) {
    const unpaid = state.properties.filter(p => p.status !== 'Paid');
    if (targetGroup === 'UNPAID') return unpaid;
    if (targetGroup === 'OVERDUE') return unpaid.filter(p => p.status === 'Overdue');
    return unpaid.filter(p => p.ward === targetGroup);
  }

  function renderReminders(state) {
    const targetGroup = document.getElementById('remTargetGroup').value;
    const targets = getReminderTargets(state, targetGroup);
    document.getElementById('remTargetSummary').textContent = `Target Recipients: ${targets.length} unpaid property(s)`;

    const unpaidAll = state.properties.filter(p => p.status !== 'Paid');
    const defBody = document.getElementById('remDefaultersBody');
    if (unpaidAll.length === 0) {
      defBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--success);padding:20px;">No pending dues!</td></tr>`;
    } else {
      defBody.innerHTML = unpaidAll.map(p => {
        const calc = GramTax.calculatePropertyTax(p, state);
        return `
          <tr>
            <td><strong>${GramTax.escapeHTML(p.id)}</strong></td>
            <td>${GramTax.escapeHTML(p.ownerName)}</td>
            <td>${GramTax.formatINR(calc.netPayable)}</td>
            <td>${GramTax.getStatusBadge(p.status)}</td>
          </tr>
        `;
      }).join('');
    }

    document.getElementById('remLogsBody').innerHTML = state.remindersLog.map(l => `
      <tr>
        <td><strong>${GramTax.escapeHTML(l.id)}</strong></td>
        <td>${GramTax.escapeHTML(l.targetGroup)}</td>
        <td><span class="badge badge-info">${GramTax.escapeHTML(l.channel)}</span></td>
        <td>${l.recipientsCount}</td>
        <td><span class="badge badge-success">${GramTax.escapeHTML(l.deliveryRate)}</span></td>
        <td>${GramTax.escapeHTML(l.sentAt)}</td>
      </tr>
    `).join('');
  }

  function buildReportData(state, reportType) {
    if (reportType === 'ward') {
      const wards = ['Ward 1 - Gandhi Nagar', 'Ward 2 - Patel Chowk', 'Ward 3 - Lake View', 'Ward 4 - Market Road'];
      const headers = ['Ward Name', 'Total Properties', 'Paid Properties', 'Unpaid Properties', 'Collected (FY)'];
      const rows = wards.map(w => {
        const wp = state.properties.filter(p => p.ward === w);
        const paid = wp.filter(p => p.status === 'Paid').length;
        const sum = state.payments
          .filter(pay => pay.ward === w && pay.financialYear === state.financialYear)
          .reduce((s, pay) => s + Number(pay.amount), 0);
        return [w, wp.length, paid, wp.length - paid, sum];
      });
      return { title: 'Ward-Wise Collection Summary', headers, rows, moneyCol: 4 };
    }

    if (reportType === 'defaulters') {
      const headers = ['Property ID', 'Owner Name', 'Ward', 'Category', 'Status', 'Net Payable (INR)'];
      const rows = state.properties
        .filter(p => p.status !== 'Paid')
        .map(p => {
          const calc = GramTax.calculatePropertyTax(p, state);
          return [p.id, p.ownerName, p.ward, p.rateCode, p.status, calc.netPayable];
        });
      return { title: 'Pending & Overdue Defaulters Report', headers, rows, moneyCol: 5 };
    }

    const channels = ['UPI / QR Code', 'WhatsApp Pay Link', 'CSC Digital Seva', 'Net Banking', 'Debit / Credit Card'];
    const headers = ['Digital Media Channel', 'Transactions Count', 'Total Collected (INR)'];
    const rows = channels.map(ch => {
      const matches = state.payments.filter(p => p.channel === ch);
      const sum = matches.reduce((s, p) => s + Number(p.amount), 0);
      return [ch, matches.length, sum];
    });
    return { title: 'Digital Media Channel Analytics', headers, rows, moneyCol: 2 };
  }

  function renderReports(state) {
    const type = document.getElementById('reportTypeSelect').value;
    const data = buildReportData(state, type);
    document.getElementById('reportHeading').textContent = data.title;
    document.getElementById('reportSubheading').textContent = `${state.panchayatName} • ${state.financialYear}`;

    document.getElementById('reportHead').innerHTML = `<tr>${data.headers.map(h => `<th>${GramTax.escapeHTML(h)}</th>`).join('')}</tr>`;
    const body = document.getElementById('reportBody');
    if (data.rows.length === 0) {
      body.innerHTML = `<tr><td colspan="${data.headers.length}" style="text-align:center;color:var(--text-light);padding:24px;">No records for this report.</td></tr>`;
      return;
    }

    body.innerHTML = data.rows.map(row => `
      <tr>${row.map((cell, idx) => `<td>${idx === data.moneyCol ? '<strong>' + GramTax.formatINR(cell) + '</strong>' : GramTax.escapeHTML(cell)}</td>`).join('')}</tr>
    `).join('');
  }

  function openAddPropertyModal() {
    const state = GramTax.getState();
    document.getElementById('newPropCitizen').innerHTML = state.citizens
      .map(c => `<option value="${GramTax.escapeHTML(c.id)}">${GramTax.escapeHTML(c.name)} (${GramTax.escapeHTML(c.id)})</option>`)
      .join('');
    document.getElementById('newPropId').value = `GT-W1-${Math.floor(130 + Math.random() * 800)}`;
    GramTax.openModal('addPropertyModal');
  }

  function openRecordPaymentModal() {
    const state = GramTax.getState();
    const unpaid = state.properties.filter(p => p.status !== 'Paid');
    const select = document.getElementById('recPayPropSelect');
    if (unpaid.length === 0) {
      GramTax.showToast('All properties are already paid!', 'info');
      return;
    }
    select.innerHTML = unpaid.map(p => {
      const calc = GramTax.calculatePropertyTax(p, state);
      return `<option value="${GramTax.escapeHTML(p.id)}">${GramTax.escapeHTML(p.id)} — ${GramTax.escapeHTML(p.ownerName)} (${GramTax.formatINR(calc.netPayable)})</option>`;
    }).join('');
    updateRecordPayPreview();
    GramTax.openModal('recordPaymentModal');
  }

  function updateRecordPayPreview() {
    const state = GramTax.getState();
    const prop = state.properties.find(p => p.id === document.getElementById('recPayPropSelect').value);
    if (!prop) return;
    const calc = GramTax.calculatePropertyTax(prop, state);
    document.getElementById('recPayPreview').innerHTML = `
      <div><strong>Owner:</strong> ${GramTax.escapeHTML(prop.ownerName)}</div>
      <div><strong>Ward:</strong> ${GramTax.escapeHTML(prop.ward)}</div>
      <div><strong>Payable Amount:</strong> <strong style="color:var(--primary-dark);">${GramTax.formatINR(calc.netPayable)}</strong></div>
    `;
  }

  function openReceiptById(receiptId) {
    const state = GramTax.getState();
    const payment = state.payments.find(p => p.receiptId === receiptId);
    if (!payment) return;
    document.getElementById('receiptModalBody').innerHTML = GramTax.renderReceiptMarkup(payment, state);
    GramTax.openModal('receiptModal');
  }

  function renderAll() {
    const state = GramTax.getState();
    renderHeaderAndBadges(state);
    if (activeTab === 'overview') renderOverview(state);
    if (activeTab === 'properties') renderProperties(state);
    if (activeTab === 'tax-rates') renderTaxRates(state);
    if (activeTab === 'payments') renderPayments(state);
    if (activeTab === 'reminders') renderReminders(state);
    if (activeTab === 'reports') renderReports(state);
  }

  // Sidebar & Navigation Events
  document.querySelectorAll('.sidebar-link[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.goto));
  });

  document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('portalSidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('open');
  });
  document.getElementById('sidebarOverlay').addEventListener('click', () => {
    document.getElementById('portalSidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  });

  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    GramTax.clearSession();
    window.location.href = 'admin-login.html';
  });

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    GramTax.resetState();
    GramTax.showToast('Demo data restored to defaults.');
    renderAll();
  });

  // Properties Actions & Filters
  document.getElementById('adminPropSearch').addEventListener('input', () => renderAll());
  document.getElementById('adminPropWardFilter').addEventListener('change', () => renderAll());
  document.getElementById('adminPropStatusFilter').addEventListener('change', () => renderAll());
  document.getElementById('openAddPropertyBtn').addEventListener('click', openAddPropertyModal);
  document.getElementById('topbarAddPropBtn').addEventListener('click', openAddPropertyModal);
  document.getElementById('closeAddPropModal').addEventListener('click', () => GramTax.closeModal('addPropertyModal'));
  document.getElementById('cancelAddPropBtn').addEventListener('click', () => GramTax.closeModal('addPropertyModal'));

  document.getElementById('addPropertyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const state = GramTax.getState();
    const citizenId = document.getElementById('newPropCitizen').value;
    const citizen = state.citizens.find(c => c.id === citizenId);
    const id = document.getElementById('newPropId').value.trim().toUpperCase();

    if (state.properties.some(p => p.id === id)) {
      GramTax.showToast('Property ID already exists!', 'error');
      return;
    }

    state.properties.unshift({
      id,
      citizenId,
      ownerName: citizen ? citizen.name : 'Citizen',
      ward: document.getElementById('newPropWard').value,
      address: document.getElementById('newPropAddress').value.trim(),
      rateCode: document.getElementById('newPropType').value,
      areaSqFt: Number(document.getElementById('newPropArea').value),
      floors: Number(document.getElementById('newPropFloors').value),
      dueDate: '2026-12-31',
      paidAmount: 0,
      status: 'Pending'
    });

    GramTax.saveState(state);
    GramTax.closeModal('addPropertyModal');
    e.target.reset();
    GramTax.showToast(`Property ${id} registered and assessed.`);
    renderAll();
  });

  document.addEventListener('change', (e) => {
    if (e.target.classList.contains('prop-status-select')) {
      const state = GramTax.getState();
      const prop = state.properties.find(p => p.id === e.target.dataset.propId);
      if (prop) {
        prop.status = e.target.value;
        if (prop.status !== 'Paid') prop.paidAmount = 0;
        GramTax.saveState(state);
        GramTax.showToast(`Status updated for ${prop.id} to ${prop.status}.`);
        renderAll();
      }
    }
  });

  // Tax Rates Save
  document.getElementById('saveTaxRatesBtn').addEventListener('click', () => {
    const state = GramTax.getState();
    document.querySelectorAll('#taxRatesBody tr[data-rate-id]').forEach(row => {
      const rate = state.taxRates.find(r => r.id === row.dataset.rateId);
      if (!rate) return;
      rate.ratePerSqFt = Number(row.querySelector('.rate-sqft').value);
      rate.sanitationCessPct = Number(row.querySelector('.rate-sanitation').value);
      rate.waterCessFlat = Number(row.querySelector('.rate-water').value);
      rate.rebatePct = Number(row.querySelector('.rate-rebate').value);
      rate.penaltyPctPerMonth = Number(row.querySelector('.rate-penalty').value);
    });
    GramTax.saveState(state);
    GramTax.showToast('Tax rates & cesses saved! Assessments recalculated.');
    renderAll();
  });

  // Payments Filters & Assisted Payment
  document.getElementById('adminPaySearch').addEventListener('input', () => renderAll());
  document.getElementById('adminPayChannelFilter').addEventListener('change', () => renderAll());
  document.getElementById('openRecordPayBtn').addEventListener('click', openRecordPaymentModal);
  document.getElementById('closeRecordPayModal').addEventListener('click', () => GramTax.closeModal('recordPaymentModal'));
  document.getElementById('cancelRecordPayBtn').addEventListener('click', () => GramTax.closeModal('recordPaymentModal'));
  document.getElementById('recPayPropSelect').addEventListener('change', updateRecordPayPreview);

  document.getElementById('recordPaymentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const state = GramTax.getState();
    const prop = state.properties.find(p => p.id === document.getElementById('recPayPropSelect').value);
    if (!prop) return;

    const channel = document.getElementById('recPayChannel').value;
    const calc = GramTax.calculatePropertyTax(prop, state);
    const receiptId = 'REC-2026-' + Math.floor(1000 + Math.random() * 9000);
    const today = new Date().toISOString().slice(0, 10);

    prop.status = 'Paid';
    prop.paidAmount = calc.netPayable;

    state.payments.unshift({
      receiptId,
      propertyId: prop.id,
      citizenId: prop.citizenId,
      ownerName: prop.ownerName,
      ward: prop.ward,
      financialYear: state.financialYear,
      amount: calc.netPayable,
      channel,
      txnRef: 'ADM' + Date.now().toString().slice(-8),
      date: today,
      status: 'Verified'
    });

    state.notifications.unshift({
      id: 'NOTIF-' + Date.now(),
      citizenId: prop.citizenId,
      title: `Digital Receipt Issued (${receiptId})`,
      message: `Payment of ${GramTax.formatINR(calc.netPayable)} for ${prop.id} via ${channel} was recorded by Gram Panchayat.`,
      channel: 'SMS',
      date: today,
      read: false
    });

    GramTax.saveState(state);
    GramTax.closeModal('recordPaymentModal');
    GramTax.showToast(`Payment recorded! Receipt ${receiptId} issued.`);
    renderAll();
    openReceiptById(receiptId);
  });

  // View Receipt Delegated
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.view-receipt-btn');
    if (btn) openReceiptById(btn.dataset.receiptId);
  });
  document.getElementById('closeReceiptModal').addEventListener('click', () => GramTax.closeModal('receiptModal'));
  document.getElementById('closeReceiptModalBtn').addEventListener('click', () => GramTax.closeModal('receiptModal'));

  // Reminders Dispatch
  document.getElementById('remTargetGroup').addEventListener('change', () => renderAll());
  document.getElementById('reminderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const state = GramTax.getState();
    const targetGroup = document.getElementById('remTargetGroup').value;
    const channel = document.getElementById('remChannel').value;
    const message = document.getElementById('remMessage').value.trim();
    const targets = getReminderTargets(state, targetGroup);

    if (targets.length === 0) {
      GramTax.showToast('No unpaid properties found in the selected target group.', 'warning');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const notifiedCitizens = new Set();
    targets.forEach(prop => {
      if (!notifiedCitizens.has(prop.citizenId)) {
        notifiedCitizens.add(prop.citizenId);
        state.notifications.unshift({
          id: 'NOTIF-' + Date.now() + '-' + prop.id,
          citizenId: prop.citizenId,
          title: `Tax Payment Reminder (${prop.id})`,
          message,
          channel: channel.includes('WhatsApp') ? 'WhatsApp' : channel,
          date: today,
          read: false
        });
      }
    });

    const targetLabel = document.getElementById('remTargetGroup').selectedOptions[0].text;
    state.remindersLog.unshift({
      id: 'REM-' + Math.floor(510 + Math.random() * 480),
      targetGroup: targetLabel,
      channel,
      recipientsCount: targets.length,
      message,
      sentAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
      deliveryRate: '100%'
    });

    GramTax.saveState(state);
    GramTax.showToast(`Dispatched ${channel} reminders to ${targets.length} property owner(s)!`);
    renderAll();
  });

  // Reports & CSV Export
  document.getElementById('reportTypeSelect').addEventListener('change', () => renderAll());
  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const state = GramTax.getState();
    const type = document.getElementById('reportTypeSelect').value;
    const data = buildReportData(state, type);

    const escapeCsv = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const csvLines = [
      data.headers.map(escapeCsv).join(','),
      ...data.rows.map(r => r.map(escapeCsv).join(','))
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gramtax-${type}-report.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    GramTax.showToast('CSV report exported!');
  });

  renderAll();
});
