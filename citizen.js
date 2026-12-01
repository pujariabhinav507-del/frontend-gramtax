/* ==========================================================================
   GramTax — Citizen Portal Controller
   Sections: Dashboard, My Properties, Pay Tax, Receipts, Notifications, Profile
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const session = GramTax.getSession();
  if (!session || session.role !== 'citizen') {
    window.location.href = 'citizen-login.html';
    return;
  }

  let selectedChannel = 'UPI / QR Code';
  let activeTab = 'dashboard';

  const TAB_TITLES = {
    'dashboard': 'Dashboard',
    'properties': 'My Properties',
    'pay-tax': 'Pay House Tax',
    'receipts': 'Digital Receipts',
    'notifications': 'Notifications',
    'profile': 'Citizen Profile'
  };

  function getCurrentCitizen(state) {
    return state.citizens.find(c => c.id === session.userId) || state.citizens[0];
  }

  function getCitizenProperties(state, citizenId) {
    return state.properties.filter(p => p.citizenId === citizenId);
  }

  function getCitizenReceipts(state, citizenId) {
    return state.payments.filter(p => p.citizenId === citizenId);
  }

  function getCitizenNotifications(state, citizenId) {
    return state.notifications.filter(n => n.citizenId === citizenId || n.citizenId === 'ALL');
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.portal-section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('.sidebar-link[data-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    const target = document.getElementById(`sec-${tabName}`);
    if (target) target.classList.add('active');
    document.getElementById('citizenPageTitle').textContent = TAB_TITLES[tabName] || 'Citizen Portal';

    // Close mobile sidebar
    document.getElementById('portalSidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');

    renderAll();
  }

  function renderHeaderAndBadges(state, citizen, props, notifs) {
    document.getElementById('citizenUserName').textContent = citizen.name;
    document.getElementById('citizenUserId').textContent = citizen.id;
    document.getElementById('citizenAvatar').textContent = citizen.name.charAt(0).toUpperCase();
    document.getElementById('citizenPanchayatMeta').textContent = `${state.panchayatName} • ${state.financialYear}`;

    const dueCount = props.filter(p => p.status !== 'Paid').length;
    const dueBadge = document.getElementById('dueBadgeCount');
    dueBadge.textContent = dueCount;
    dueBadge.style.display = dueCount > 0 ? 'inline-block' : 'none';

    const unreadCount = notifs.filter(n => !n.read).length;
    const notifBadge = document.getElementById('notifBadgeCount');
    notifBadge.textContent = unreadCount;
    notifBadge.style.display = unreadCount > 0 ? 'inline-block' : 'none';
  }

  function renderDashboard(state, citizen, props, receipts, notifs) {
    const totalPending = props.reduce((sum, p) => sum + GramTax.calculatePropertyTax(p, state).netPayable, 0);
    const totalPaidFY = receipts
      .filter(r => r.financialYear === state.financialYear)
      .reduce((sum, r) => sum + Number(r.amount), 0);
    const unreadAlerts = notifs.filter(n => !n.read).length;

    document.getElementById('citizenKpiGrid').innerHTML = `
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">My Properties</span>
          <span class="kpi-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg></span>
        </div>
        <div class="kpi-value">${props.length}</div>
        <div class="kpi-sub">Registered in ${GramTax.escapeHTML(citizen.ward)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Total Tax Due</span>
          <span class="kpi-icon" style="background:var(--warning-bg);color:var(--warning);"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></span>
        </div>
        <div class="kpi-value">${GramTax.formatINR(totalPending)}</div>
        <div class="kpi-sub">${props.filter(p => p.status !== 'Paid').length} property(s) awaiting payment</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Paid (${GramTax.escapeHTML(state.financialYear)})</span>
          <span class="kpi-icon" style="background:var(--success-bg);color:var(--success);"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></span>
        </div>
        <div class="kpi-value">${GramTax.formatINR(totalPaidFY)}</div>
        <div class="kpi-sub">${receipts.length} verified digital receipts</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-top">
          <span class="kpi-label">Unread Alerts</span>
          <span class="kpi-icon" style="background:var(--info-bg);color:var(--info);"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/></svg></span>
        </div>
        <div class="kpi-value">${unreadAlerts}</div>
        <div class="kpi-sub">SMS, WhatsApp &amp; Portal updates</div>
      </div>
    `;

    const pendingProps = props.filter(p => p.status !== 'Paid');
    const pendingBody = document.getElementById('dashPendingBody');
    if (pendingProps.length === 0) {
      pendingBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--success);font-weight:600;padding:24px;">All properties are paid for ${GramTax.escapeHTML(state.financialYear)}!</td></tr>`;
    } else {
      pendingBody.innerHTML = pendingProps.map(p => {
        const calc = GramTax.calculatePropertyTax(p, state);
        return `
          <tr>
            <td><strong>${GramTax.escapeHTML(p.id)}</strong></td>
            <td>${GramTax.escapeHTML(p.ward)}<br><span style="font-size:0.78rem;color:var(--text-light);">${GramTax.escapeHTML(calc.rateType)}</span></td>
            <td><strong>${GramTax.formatINR(calc.netPayable)}</strong></td>
            <td>${GramTax.getStatusBadge(p.status)}</td>
            <td><button class="btn btn-primary btn-sm pay-now-btn" data-prop-id="${GramTax.escapeHTML(p.id)}">Pay Now</button></td>
          </tr>
        `;
      }).join('');
    }

    const alertsFeed = document.getElementById('dashAlertsFeed');
    if (notifs.length === 0) {
      alertsFeed.innerHTML = '<p style="padding:20px;color:var(--text-light);">No notifications yet.</p>';
    } else {
      alertsFeed.innerHTML = notifs.slice(0, 4).map(n => `
        <div class="notif-item ${n.read ? '' : 'unread'}">
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span class="badge badge-info">${GramTax.escapeHTML(n.channel)}</span>
              <strong style="font-size:0.88rem;">${GramTax.escapeHTML(n.title)}</strong>
            </div>
            <p style="font-size:0.82rem;color:var(--text-muted);">${GramTax.escapeHTML(n.message)}</p>
          </div>
          <span style="font-size:0.75rem;color:var(--text-light);white-space:nowrap;">${GramTax.escapeHTML(n.date)}</span>
        </div>
      `).join('');
    }
  }

  function renderProperties(state, props) {
    const query = (document.getElementById('propSearchInput').value || '').trim().toLowerCase();
    const statusFilter = document.getElementById('propStatusFilter').value;

    const filtered = props.filter(p => {
      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
      const matchesQuery = !query || p.id.toLowerCase().includes(query) || p.address.toLowerCase().includes(query) || p.ward.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });

    const grid = document.getElementById('citizenPropertiesGrid');
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="card"><div class="card-body" style="text-align:center;color:var(--text-light);">No matching properties found.</div></div>`;
      return;
    }

    grid.innerHTML = filtered.map(p => {
      const calc = GramTax.calculatePropertyTax(p, state);
      return `
        <div class="card" style="margin-bottom:0;">
          <div class="card-header">
            <div>
              <h3>${GramTax.escapeHTML(p.id)}</h3>
              <span style="font-size:0.8rem;color:var(--text-light);">${GramTax.escapeHTML(p.ward)}</span>
            </div>
            ${GramTax.getStatusBadge(p.status)}
          </div>
          <div class="card-body">
            <p style="font-size:0.9rem;margin-bottom:12px;"><strong>Address:</strong> ${GramTax.escapeHTML(p.address)}</p>
            <div class="summary-row"><span>Category</span><strong>${GramTax.escapeHTML(calc.rateType)}</strong></div>
            <div class="summary-row"><span>Built-up Area / Floors</span><strong>${p.areaSqFt} sq.ft. (${p.floors} Floor)</strong></div>
            <div class="summary-row"><span>Annual Tax Assessment</span><strong>${GramTax.formatINR(calc.annualTotal)}</strong></div>
            <div class="summary-row"><span>Due Date</span><strong>${GramTax.escapeHTML(p.dueDate)}</strong></div>
            <div class="summary-row total">
              <span>${p.status === 'Paid' ? 'Paid Amount' : 'Net Payable'}</span>
              <span>${p.status === 'Paid' ? GramTax.formatINR(p.paidAmount) : GramTax.formatINR(calc.netPayable)}</span>
            </div>
            <div style="margin-top:14px;display:flex;gap:10px;">
              ${p.status === 'Paid'
                ? `<button class="btn btn-outline btn-sm view-prop-receipt-btn" data-prop-id="${GramTax.escapeHTML(p.id)}">View Receipt</button>`
                : `<button class="btn btn-primary btn-sm pay-now-btn" data-prop-id="${GramTax.escapeHTML(p.id)}">Pay Tax via Digital Media →</button>`
              }
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderPayTax(state, props, preselectPropId) {
    const select = document.getElementById('payPropertySelect');
    const currentVal = preselectPropId || select.value;

    const payableProps = props.filter(p => p.status !== 'Paid');
    const listToShow = payableProps.length > 0 ? payableProps : props;

    select.innerHTML = listToShow.map(p => {
      const calc = GramTax.calculatePropertyTax(p, state);
      const label = p.status === 'Paid'
        ? `${p.id} — ${p.address} (Paid)`
        : `${p.id} — ${p.address} (Due: ${GramTax.formatINR(calc.netPayable)})`;
      return `<option value="${GramTax.escapeHTML(p.id)}">${GramTax.escapeHTML(label)}</option>`;
    }).join('');

    if (currentVal && listToShow.some(p => p.id === currentVal)) {
      select.value = currentVal;
    }

    updatePayBreakdown(state, props);
    renderChannelInputBox();
  }

  function updatePayBreakdown(state, props) {
    const propId = document.getElementById('payPropertySelect').value;
    const prop = props.find(p => p.id === propId);
    const box = document.getElementById('payBreakdownBox');
    const payBtn = document.getElementById('confirmPayBtn');

    if (!prop) {
      box.innerHTML = '<p style="color:var(--text-light);">No property selected.</p>';
      payBtn.disabled = true;
      return;
    }

    const calc = GramTax.calculatePropertyTax(prop, state);
    payBtn.disabled = prop.status === 'Paid';
    payBtn.textContent = prop.status === 'Paid'
      ? 'Already Paid for Current FY'
      : `Confirm & Pay ${GramTax.formatINR(calc.netPayable)} via ${selectedChannel}`;

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <strong>${GramTax.escapeHTML(prop.id)} • ${GramTax.escapeHTML(prop.ward)}</strong>
        ${GramTax.getStatusBadge(prop.status)}
      </div>
      <div class="summary-row"><span>Construction Type</span><span>${GramTax.escapeHTML(calc.rateType)}</span></div>
      <div class="summary-row"><span>Base Tax (${prop.areaSqFt} sq.ft. × ₹${calc.ratePerSqFt})</span><span>${GramTax.formatINR(calc.baseTax)}</span></div>
      <div class="summary-row"><span>Sanitation &amp; Streetlight Cess</span><span>${GramTax.formatINR(calc.sanitationCess)}</span></div>
      <div class="summary-row"><span>Water Supply Cess</span><span>${GramTax.formatINR(calc.waterCess)}</span></div>
      ${calc.rebate > 0 ? `<div class="summary-row" style="color:var(--success);"><span>Early Digital Payment Rebate</span><span>- ${GramTax.formatINR(calc.rebate)}</span></div>` : ''}
      ${calc.penalty > 0 ? `<div class="summary-row" style="color:var(--danger);"><span>Overdue Late Penalty</span><span>+ ${GramTax.formatINR(calc.penalty)}</span></div>` : ''}
      <div class="summary-row total"><span>Total Payable</span><span>${GramTax.formatINR(calc.netPayable)}</span></div>
      <div style="margin-top:14px;padding:12px;background:var(--primary-light);border-radius:var(--radius-md);font-size:0.82rem;color:var(--primary-dark);">
        Instant digital receipt will be generated and dispatched to your registered WhatsApp &amp; SMS.
      </div>
    `;
  }

  function renderChannelInputBox() {
    const box = document.getElementById('payChannelBox');
    if (selectedChannel === 'UPI / QR Code') {
      box.innerHTML = `
        <div class="qr-box">
          <svg width="78" height="78" viewBox="0 0 36 36" fill="none" style="flex-shrink:0;">
            <rect width="36" height="36" rx="4" fill="#ffffff" stroke="#cbd5e1"/>
            <rect x="4" y="4" width="10" height="10" stroke="#0f5c3e" stroke-width="2"/>
            <rect x="7" y="7" width="4" height="4" fill="#0f5c3e"/>
            <rect x="22" y="4" width="10" height="10" stroke="#0f5c3e" stroke-width="2"/>
            <rect x="25" y="7" width="4" height="4" fill="#0f5c3e"/>
            <rect x="4" y="22" width="10" height="10" stroke="#0f5c3e" stroke-width="2"/>
            <rect x="7" y="25" width="4" height="4" fill="#0f5c3e"/>
            <path d="M18 6h2v6h-2zm0 10h6v2h-6zm8 4h6v2h-6zm-8 6h4v6h-4zm8 2h6v4h-6z" fill="#0f172a"/>
          </svg>
          <div style="flex:1;">
            <strong style="font-size:0.92rem;">Scan BharatQR or Enter UPI ID</strong>
            <p style="font-size:0.8rem;color:var(--text-muted);margin:4px 0 8px;">Merchant VPA: <code>gramtax.sundarpur@upi</code></p>
            <input type="text" id="payInputDetail" class="input" placeholder="Your UPI ID (e.g. rajesh@okaxis)" value="rajeshverma@upi" />
          </div>
        </div>
      `;
    } else if (selectedChannel === 'WhatsApp Pay Link') {
      box.innerHTML = `
        <div class="form-group">
          <label for="payInputDetail">WhatsApp Registered Mobile Number</label>
          <input type="tel" id="payInputDetail" class="input" value="9876543210" placeholder="10-digit WhatsApp number" />
        </div>
      `;
    } else if (selectedChannel === 'Debit / Credit Card') {
      box.innerHTML = `
        <div class="form-row">
          <div class="form-group">
            <label for="payInputDetail">Card Number (Last 4 or Full)</label>
            <input type="text" id="payInputDetail" class="input" value="4532 XXXX XXXX 8819" />
          </div>
          <div class="form-group">
            <label>Expiry / CVV</label>
            <input type="text" class="input" value="09/29 • 442" />
          </div>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="form-group">
          <label for="payInputDetail">Select Bank</label>
          <select id="payInputDetail" class="input">
            <option>State Bank of India (SBI)</option>
            <option>Punjab National Bank (PNB)</option>
            <option>Baroda UP Gramin Bank</option>
            <option>HDFC Bank</option>
          </select>
        </div>
      `;
    }
  }

  function renderReceipts(receipts) {
    const query = (document.getElementById('receiptSearchInput').value || '').trim().toLowerCase();
    const filtered = receipts.filter(r =>
      !query || r.receiptId.toLowerCase().includes(query) || r.propertyId.toLowerCase().includes(query)
    );

    const tbody = document.getElementById('citizenReceiptsBody');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-light);padding:24px;">No digital receipts found.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(r => `
      <tr>
        <td><strong>${GramTax.escapeHTML(r.receiptId)}</strong></td>
        <td>${GramTax.escapeHTML(r.propertyId)}</td>
        <td>${GramTax.escapeHTML(r.financialYear)}</td>
        <td><span class="badge badge-info">${GramTax.escapeHTML(r.channel)}</span></td>
        <td>${GramTax.escapeHTML(r.date)}</td>
        <td><strong>${GramTax.formatINR(r.amount)}</strong></td>
        <td><button class="btn btn-outline btn-sm view-receipt-btn" data-receipt-id="${GramTax.escapeHTML(r.receiptId)}">View / Print</button></td>
      </tr>
    `).join('');
  }

  function renderNotifications(notifs) {
    const filter = document.getElementById('notifFilterSelect').value;
    const filtered = filter === 'UNREAD' ? notifs.filter(n => !n.read) : notifs;
    const list = document.getElementById('citizenNotificationsList');

    if (filtered.length === 0) {
      list.innerHTML = `<div style="padding:28px;text-align:center;color:var(--text-light);">No notifications to display.</div>`;
      return;
    }

    list.innerHTML = filtered.map(n => `
      <div class="notif-item ${n.read ? '' : 'unread'}">
        <div style="flex:1;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap;">
            <span class="badge badge-info">${GramTax.escapeHTML(n.channel)}</span>
            <strong>${GramTax.escapeHTML(n.title)}</strong>
            ${n.read ? '' : '<span class="badge badge-success">New</span>'}
          </div>
          <p style="font-size:0.88rem;color:var(--text-muted);">${GramTax.escapeHTML(n.message)}</p>
          <span style="font-size:0.76rem;color:var(--text-light);">Received: ${GramTax.escapeHTML(n.date)}</span>
        </div>
        ${n.read ? '' : `<button class="btn btn-ghost btn-sm mark-read-btn" data-notif-id="${GramTax.escapeHTML(n.id)}">Mark Read</button>`}
      </div>
    `).join('');
  }

  function renderProfile(citizen) {
    document.getElementById('profCitizenId').value = citizen.id;
    document.getElementById('profAadhaar').value = citizen.aadhaarMasked;
    document.getElementById('profName').value = citizen.name;
    document.getElementById('profMobile').value = citizen.mobile;
    document.getElementById('profEmail').value = citizen.email || '';
    document.getElementById('profWard').value = citizen.ward;
    document.getElementById('profAddress').value = citizen.address;

    document.getElementById('prefWhatsapp').checked = !!citizen.preferences?.whatsappReceipts;
    document.getElementById('prefSms').checked = !!citizen.preferences?.smsReminders;
    document.getElementById('prefEmail').checked = !!citizen.preferences?.emailStatements;
    document.getElementById('prefIvr').checked = !!citizen.preferences?.ivrVoiceAlerts;
  }

  function openReceiptById(receiptId) {
    const state = GramTax.getState();
    const payment = state.payments.find(p => p.receiptId === receiptId);
    if (!payment) return;
    document.getElementById('receiptModalBody').innerHTML = GramTax.renderReceiptMarkup(payment, state);
    GramTax.openModal('receiptModal');
  }

  function renderAll(preselectPropId) {
    const state = GramTax.getState();
    const citizen = getCurrentCitizen(state);
    const props = getCitizenProperties(state, citizen.id);
    const receipts = getCitizenReceipts(state, citizen.id);
    const notifs = getCitizenNotifications(state, citizen.id);

    renderHeaderAndBadges(state, citizen, props, notifs);
    if (activeTab === 'dashboard') renderDashboard(state, citizen, props, receipts, notifs);
    if (activeTab === 'properties') renderProperties(state, props);
    if (activeTab === 'pay-tax') renderPayTax(state, props, preselectPropId);
    if (activeTab === 'receipts') renderReceipts(receipts);
    if (activeTab === 'notifications') renderNotifications(notifs);
    if (activeTab === 'profile') renderProfile(citizen);
  }

  // Sidebar & Navigation Events
  document.querySelectorAll('.sidebar-link[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.goto));
  });

  document.getElementById('topbarQuickPayBtn').addEventListener('click', () => switchTab('pay-tax'));

  document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('portalSidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('open');
  });

  document.getElementById('sidebarOverlay').addEventListener('click', () => {
    document.getElementById('portalSidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  });

  document.getElementById('citizenLogoutBtn').addEventListener('click', () => {
    GramTax.clearSession();
    window.location.href = 'citizen-login.html';
  });

  // Delegated dynamic actions
  document.addEventListener('click', (e) => {
    const payBtn = e.target.closest('.pay-now-btn');
    if (payBtn) {
      const propId = payBtn.dataset.propId;
      activeTab = 'pay-tax';
      document.querySelectorAll('.portal-section').forEach(sec => sec.classList.remove('active'));
      document.querySelectorAll('.sidebar-link[data-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === 'pay-tax'));
      document.getElementById('sec-pay-tax').classList.add('active');
      document.getElementById('citizenPageTitle').textContent = TAB_TITLES['pay-tax'];
      renderAll(propId);
      return;
    }

    const receiptBtn = e.target.closest('.view-receipt-btn');
    if (receiptBtn) {
      openReceiptById(receiptBtn.dataset.receiptId);
      return;
    }

    const propReceiptBtn = e.target.closest('.view-prop-receipt-btn');
    if (propReceiptBtn) {
      const state = GramTax.getState();
      const payment = state.payments.find(p => p.propertyId === propReceiptBtn.dataset.propId);
      if (payment) openReceiptById(payment.receiptId);
      else GramTax.showToast('No receipt record found for this property.', 'warning');
      return;
    }

    const markBtn = e.target.closest('.mark-read-btn');
    if (markBtn) {
      const state = GramTax.getState();
      const n = state.notifications.find(item => item.id === markBtn.dataset.notifId);
      if (n) {
        n.read = true;
        GramTax.saveState(state);
        renderAll();
      }
    }
  });

  // Filters
  document.getElementById('propSearchInput').addEventListener('input', () => renderAll());
  document.getElementById('propStatusFilter').addEventListener('change', () => renderAll());
  document.getElementById('receiptSearchInput').addEventListener('input', () => renderAll());
  document.getElementById('notifFilterSelect').addEventListener('change', () => renderAll());

  document.getElementById('markAllReadBtn').addEventListener('click', () => {
    const state = GramTax.getState();
    const citizen = getCurrentCitizen(state);
    state.notifications.forEach(n => {
      if (n.citizenId === citizen.id || n.citizenId === 'ALL') n.read = true;
    });
    GramTax.saveState(state);
    GramTax.showToast('All notifications marked as read.');
    renderAll();
  });

  // Pay Tax Interactive Controls
  document.getElementById('payPropertySelect').addEventListener('change', () => {
    const state = GramTax.getState();
    const citizen = getCurrentCitizen(state);
    updatePayBreakdown(state, getCitizenProperties(state, citizen.id));
  });

  document.querySelectorAll('.pay-method-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.pay-method-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedChannel = card.dataset.method;
      renderChannelInputBox();
      const state = GramTax.getState();
      const citizen = getCurrentCitizen(state);
      updatePayBreakdown(state, getCitizenProperties(state, citizen.id));
    });
  });

  document.getElementById('confirmPayBtn').addEventListener('click', () => {
    const state = GramTax.getState();
    const citizen = getCurrentCitizen(state);
    const propId = document.getElementById('payPropertySelect').value;
    const prop = state.properties.find(p => p.id === propId && p.citizenId === citizen.id);

    if (!prop || prop.status === 'Paid') {
      GramTax.showToast('Selected property has no pending dues.', 'warning');
      return;
    }

    const calc = GramTax.calculatePropertyTax(prop, state);
    const receiptId = 'REC-2026-' + Math.floor(1000 + Math.random() * 9000);
    const txnRef = 'GT' + Date.now().toString().slice(-9);
    const today = new Date().toISOString().slice(0, 10);

    prop.status = 'Paid';
    prop.paidAmount = calc.netPayable;

    const payment = {
      receiptId,
      propertyId: prop.id,
      citizenId: citizen.id,
      ownerName: citizen.name,
      ward: prop.ward,
      financialYear: state.financialYear,
      amount: calc.netPayable,
      channel: selectedChannel,
      txnRef,
      date: today,
      status: 'Verified'
    };

    state.payments.unshift(payment);
    state.notifications.unshift({
      id: 'NOTIF-' + Date.now(),
      citizenId: citizen.id,
      title: `Digital Receipt Issued (${receiptId})`,
      message: `Payment of ${GramTax.formatINR(calc.netPayable)} for ${prop.id} via ${selectedChannel} was verified. Receipt sent via WhatsApp & SMS.`,
      channel: citizen.preferences?.whatsappReceipts ? 'WhatsApp' : 'Portal',
      date: today,
      read: false
    });

    GramTax.saveState(state);
    GramTax.showToast(`Payment of ${GramTax.formatINR(calc.netPayable)} successful!`, 'success');
    renderAll();
    openReceiptById(receiptId);
  });

  // Profile & Preferences Save
  document.getElementById('citizenProfileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const state = GramTax.getState();
    const citizen = getCurrentCitizen(state);
    citizen.name = document.getElementById('profName').value.trim();
    citizen.mobile = document.getElementById('profMobile').value.trim();
    citizen.email = document.getElementById('profEmail').value.trim();
    citizen.address = document.getElementById('profAddress').value.trim();
    GramTax.saveState(state);
    GramTax.setSession({ role: 'citizen', userId: citizen.id, name: citizen.name });
    GramTax.showToast('Profile details updated successfully.');
    renderAll();
  });

  document.getElementById('savePrefsBtn').addEventListener('click', () => {
    const state = GramTax.getState();
    const citizen = getCurrentCitizen(state);
    citizen.preferences = {
      whatsappReceipts: document.getElementById('prefWhatsapp').checked,
      smsReminders: document.getElementById('prefSms').checked,
      emailStatements: document.getElementById('prefEmail').checked,
      ivrVoiceAlerts: document.getElementById('prefIvr').checked
    };
    GramTax.saveState(state);
    GramTax.showToast('Digital media preferences saved.');
  });

  // Modal Close Handlers
  document.getElementById('closeReceiptModal').addEventListener('click', () => GramTax.closeModal('receiptModal'));
  document.getElementById('closeReceiptModalBtn').addEventListener('click', () => GramTax.closeModal('receiptModal'));

  renderAll();
});
