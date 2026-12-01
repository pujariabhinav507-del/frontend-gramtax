/* ==========================================================================
   GramTax — Shared Data Store & Business Logic (localStorage backed)
   Works cleanly over both http:// and file:// protocols.
   ========================================================================== */

(function (global) {
  const STORAGE_KEY = 'gramtax_state_v1';
  const SESSION_KEY = 'gramtax_session_v1';

  const DEFAULT_STATE = {
    panchayatName: 'Sundarpur Gram Panchayat',
    district: 'Varanasi, Uttar Pradesh',
    financialYear: 'FY 2026–27',
    taxRates: [
      {
        id: 'rate-rcc',
        type: 'Residential (RCC / Pucca)',
        code: 'RCC',
        ratePerSqFt: 2.5,
        sanitationCessPct: 10,
        waterCessFlat: 180,
        rebatePct: 5,
        penaltyPctPerMonth: 1.5
      },
      {
        id: 'rate-semi',
        type: 'Residential (Semi-Pucca)',
        code: 'SEMI',
        ratePerSqFt: 1.5,
        sanitationCessPct: 8,
        waterCessFlat: 120,
        rebatePct: 5,
        penaltyPctPerMonth: 1.0
      },
      {
        id: 'rate-kaccha',
        type: 'Residential (Kaccha / Kutir)',
        code: 'KACCHA',
        ratePerSqFt: 0.75,
        sanitationCessPct: 5,
        waterCessFlat: 60,
        rebatePct: 10,
        penaltyPctPerMonth: 0.5
      },
      {
        id: 'rate-comm',
        type: 'Commercial / Shop',
        code: 'COMM',
        ratePerSqFt: 5.0,
        sanitationCessPct: 15,
        waterCessFlat: 360,
        rebatePct: 3,
        penaltyPctPerMonth: 2.0
      }
    ],
    citizens: [
      {
        id: 'CIT-1001',
        name: 'Rajesh Kumar Verma',
        mobile: '9876543210',
        email: 'rajesh.verma@example.in',
        password: 'citizen123',
        ward: 'Ward 1 - Gandhi Nagar',
        address: 'House No. 42, Near Panchayat Bhawan, Sundarpur',
        aadhaarMasked: 'XXXX-XXXX-4821',
        preferences: {
          whatsappReceipts: true,
          smsReminders: true,
          emailStatements: true,
          ivrVoiceAlerts: false
        }
      },
      {
        id: 'CIT-1002',
        name: 'Sunita Devi Sharma',
        mobile: '9811223344',
        email: 'sunita.sharma@example.in',
        password: 'citizen123',
        ward: 'Ward 2 - Patel Chowk',
        address: 'Plot 18, Patel Chowk Main Road, Sundarpur',
        aadhaarMasked: 'XXXX-XXXX-9104',
        preferences: {
          whatsappReceipts: true,
          smsReminders: true,
          emailStatements: false,
          ivrVoiceAlerts: true
        }
      },
      {
        id: 'CIT-1003',
        name: 'Mahesh Prasad Yadav',
        mobile: '9765432109',
        email: 'mahesh.yadav@example.in',
        password: 'citizen123',
        ward: 'Ward 3 - Lake View',
        address: 'H.No. 112, Talab Road, Sundarpur',
        aadhaarMasked: 'XXXX-XXXX-3357',
        preferences: {
          whatsappReceipts: true,
          smsReminders: true,
          emailStatements: false,
          ivrVoiceAlerts: false
        }
      }
    ],
    admins: [
      {
        id: 'ADM-01',
        name: 'Suresh Tiwari',
        role: 'Gram Panchayat Secretary',
        username: 'admin@gramtax.gov.in',
        password: 'admin123',
        mobile: '9415001122'
      }
    ],
    properties: [
      {
        id: 'GT-W1-101',
        citizenId: 'CIT-1001',
        ownerName: 'Rajesh Kumar Verma',
        ward: 'Ward 1 - Gandhi Nagar',
        address: 'House No. 42, Near Panchayat Bhawan',
        rateCode: 'RCC',
        areaSqFt: 1200,
        floors: 2,
        dueDate: '2026-12-31',
        paidAmount: 0,
        status: 'Pending'
      },
      {
        id: 'GT-W1-108',
        citizenId: 'CIT-1001',
        ownerName: 'Rajesh Kumar Verma',
        ward: 'Ward 1 - Gandhi Nagar',
        address: 'Shop 04, Panchayat Market Complex',
        rateCode: 'COMM',
        areaSqFt: 450,
        floors: 1,
        dueDate: '2026-10-31',
        paidAmount: 0,
        status: 'Overdue'
      },
      {
        id: 'GT-W2-204',
        citizenId: 'CIT-1001',
        ownerName: 'Rajesh Kumar Verma',
        ward: 'Ward 2 - Patel Chowk',
        address: 'Ancestral Home 19, Patel Chowk',
        rateCode: 'SEMI',
        areaSqFt: 900,
        floors: 1,
        dueDate: '2026-12-31',
        paidAmount: 1578,
        status: 'Paid'
      },
      {
        id: 'GT-W2-215',
        citizenId: 'CIT-1002',
        ownerName: 'Sunita Devi Sharma',
        ward: 'Ward 2 - Patel Chowk',
        address: 'Plot 18, Patel Chowk Main Road',
        rateCode: 'RCC',
        areaSqFt: 1450,
        floors: 2,
        dueDate: '2026-12-31',
        paidAmount: 4168,
        status: 'Paid'
      },
      {
        id: 'GT-W3-309',
        citizenId: 'CIT-1003',
        ownerName: 'Mahesh Prasad Yadav',
        ward: 'Ward 3 - Lake View',
        address: 'H.No. 112, Talab Road',
        rateCode: 'SEMI',
        areaSqFt: 1100,
        floors: 1,
        dueDate: '2026-10-15',
        paidAmount: 0,
        status: 'Overdue'
      },
      {
        id: 'GT-W4-412',
        citizenId: 'CIT-1002',
        ownerName: 'Sunita Devi Sharma',
        ward: 'Ward 4 - Market Road',
        address: 'Kiosk 09, Bus Stand Road',
        rateCode: 'COMM',
        areaSqFt: 320,
        floors: 1,
        dueDate: '2026-12-31',
        paidAmount: 0,
        status: 'Pending'
      },
      {
        id: 'GT-W4-420',
        citizenId: 'CIT-1003',
        ownerName: 'Mahesh Prasad Yadav',
        ward: 'Ward 4 - Market Road',
        address: 'Cottage 05, East Canal',
        rateCode: 'KACCHA',
        areaSqFt: 650,
        floors: 1,
        dueDate: '2026-12-31',
        paidAmount: 572,
        status: 'Paid'
      }
    ],
    payments: [
      {
        receiptId: 'REC-2026-8841',
        propertyId: 'GT-W2-204',
        citizenId: 'CIT-1001',
        ownerName: 'Rajesh Kumar Verma',
        ward: 'Ward 2 - Patel Chowk',
        financialYear: 'FY 2026–27',
        amount: 1578,
        channel: 'UPI / QR Code',
        txnRef: 'UPI63291048219',
        date: '2026-11-12',
        status: 'Verified'
      },
      {
        receiptId: 'REC-2026-8819',
        propertyId: 'GT-W2-215',
        citizenId: 'CIT-1002',
        ownerName: 'Sunita Devi Sharma',
        ward: 'Ward 2 - Patel Chowk',
        financialYear: 'FY 2026–27',
        amount: 4168,
        channel: 'WhatsApp Pay Link',
        txnRef: 'WAP91028374651',
        date: '2026-11-08',
        status: 'Verified'
      },
      {
        receiptId: 'REC-2026-8790',
        propertyId: 'GT-W4-420',
        citizenId: 'CIT-1003',
        ownerName: 'Mahesh Prasad Yadav',
        ward: 'Ward 4 - Market Road',
        financialYear: 'FY 2026–27',
        amount: 572,
        channel: 'CSC Digital Seva',
        txnRef: 'CSC44091283711',
        date: '2026-10-29',
        status: 'Verified'
      },
      {
        receiptId: 'REC-2025-7410',
        propertyId: 'GT-W1-101',
        citizenId: 'CIT-1001',
        ownerName: 'Rajesh Kumar Verma',
        ward: 'Ward 1 - Gandhi Nagar',
        financialYear: 'FY 2025–26',
        amount: 3480,
        channel: 'Net Banking',
        txnRef: 'NBK77120984122',
        date: '2025-12-18',
        status: 'Verified'
      }
    ],
    notifications: [
      {
        id: 'NOTIF-1',
        citizenId: 'CIT-1001',
        title: 'House Tax Overdue Alert — Shop 04 (GT-W1-108)',
        message: 'Your commercial property tax for GT-W1-108 is overdue. Pay via UPI/QR before Dec 15 to avoid extra monthly penalty.',
        channel: 'WhatsApp',
        date: '2026-11-28',
        read: false
      },
      {
        id: 'NOTIF-2',
        citizenId: 'CIT-1001',
        title: '5% Early Digital Rebate Active',
        message: 'Pay FY 2026–27 house tax for GT-W1-101 via GramTax UPI or Portal and save 5% automatically.',
        channel: 'SMS',
        date: '2026-11-20',
        read: false
      },
      {
        id: 'NOTIF-3',
        citizenId: 'CIT-1001',
        title: 'Digital Receipt Issued (REC-2026-8841)',
        message: 'Thank you! Payment of ₹1,578 for GT-W2-204 via UPI/QR was confirmed and sent to your WhatsApp.',
        channel: 'Portal',
        date: '2026-11-12',
        read: true
      }
    ],
    remindersLog: [
      {
        id: 'REM-501',
        targetGroup: 'Overdue Properties (All Wards)',
        channel: 'WhatsApp + SMS',
        recipientsCount: 2,
        message: 'Namaste! Your GramTax house tax for FY 2026–27 is due. Click the instant UPI payment link to pay from home and get a digital receipt.',
        sentAt: '2026-11-28 10:30 AM',
        deliveryRate: '100%'
      },
      {
        id: 'REM-500',
        targetGroup: 'Ward 1 - Gandhi Nagar',
        channel: 'IVR Voice Call (Hindi)',
        recipientsCount: 18,
        message: 'Automated voice reminder about 5% digital rebate camp at Panchayat Bhawan & online UPI payment.',
        sentAt: '2026-11-19 04:15 PM',
        deliveryRate: '94%'
      }
    ]
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = clone(DEFAULT_STATE);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return JSON.parse(raw);
    } catch (e) {
      return clone(DEFAULT_STATE);
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function resetState() {
    const seed = clone(DEFAULT_STATE);
    saveState(seed);
    return seed;
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function calculatePropertyTax(property, state) {
    const current = state || getState();
    const rate = current.taxRates.find(r => r.code === property.rateCode) || current.taxRates[0];
    const baseTax = Math.round(property.areaSqFt * rate.ratePerSqFt * (1 + ((property.floors || 1) - 1) * 0.25));
    const sanitationCess = Math.round((baseTax * rate.sanitationCessPct) / 100);
    const waterCess = Number(rate.waterCessFlat || 0);
    const grossTax = baseTax + sanitationCess + waterCess;

    const isOverdue = property.status === 'Overdue';
    const penalty = isOverdue ? Math.round((grossTax * rate.penaltyPctPerMonth) / 100) : 0;
    const rebate = !isOverdue && property.status !== 'Paid' ? Math.round((baseTax * rate.rebatePct) / 100) : 0;
    const netPayable = property.status === 'Paid' ? 0 : Math.max(0, grossTax + penalty - rebate);

    return {
      rateType: rate.type,
      ratePerSqFt: rate.ratePerSqFt,
      baseTax,
      sanitationCess,
      waterCess,
      grossTax,
      penalty,
      rebate,
      netPayable,
      annualTotal: grossTax
    };
  }

  function formatINR(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function getStatusBadge(status) {
    const safe = escapeHTML(status);
    switch (status) {
      case 'Paid':
      case 'Verified':
        return `<span class="badge badge-success">${safe}</span>`;
      case 'Pending':
        return `<span class="badge badge-warning">${safe}</span>`;
      case 'Overdue':
        return `<span class="badge badge-danger">${safe}</span>`;
      default:
        return `<span class="badge badge-neutral">${safe}</span>`;
    }
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('open');
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('open');
  }

  function renderReceiptMarkup(payment, state) {
    const current = state || getState();
    const prop = current.properties.find(p => p.id === payment.propertyId);
    return `
      <div class="receipt-sheet" id="printable-receipt">
        <div class="receipt-banner">
          <div>
            <strong style="font-size:1.15rem;color:var(--primary-dark);">GramTax Digital Receipt</strong>
            <div style="font-size:0.82rem;color:var(--text-muted);">${escapeHTML(current.panchayatName)} • ${escapeHTML(current.district)}</div>
          </div>
          <div style="text-align:right;">
            <span class="badge badge-success">Verified Digital Payment</span>
            <div style="font-size:0.78rem;color:var(--text-light);margin-top:4px;">${escapeHTML(payment.receiptId)}</div>
          </div>
        </div>
        <div class="summary-row"><span>Financial Year</span><strong>${escapeHTML(payment.financialYear)}</strong></div>
        <div class="summary-row"><span>Property ID</span><strong>${escapeHTML(payment.propertyId)}</strong></div>
        <div class="summary-row"><span>Owner Name</span><strong>${escapeHTML(payment.ownerName)}</strong></div>
        <div class="summary-row"><span>Ward / Address</span><strong>${escapeHTML(payment.ward)}${prop ? ' — ' + escapeHTML(prop.address) : ''}</strong></div>
        <div class="summary-row"><span>Digital Media Channel</span><strong>${escapeHTML(payment.channel)}</strong></div>
        <div class="summary-row"><span>Transaction Ref ID</span><strong>${escapeHTML(payment.txnRef)}</strong></div>
        <div class="summary-row"><span>Payment Date</span><strong>${escapeHTML(payment.date)}</strong></div>
        <div class="summary-row total"><span>Total Amount Paid</span><span>${formatINR(payment.amount)}</span></div>
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;color:var(--text-light);">
          <span>Digitally signed by GramTax e-Governance Gateway. Valid without physical stamp.</span>
          <svg width="46" height="46" viewBox="0 0 36 36" fill="none" aria-label="Verification QR">
            <rect width="36" height="36" rx="4" fill="#f1f5f9"/>
            <rect x="4" y="4" width="10" height="10" stroke="#0f5c3e" stroke-width="2"/>
            <rect x="7" y="7" width="4" height="4" fill="#0f5c3e"/>
            <rect x="22" y="4" width="10" height="10" stroke="#0f5c3e" stroke-width="2"/>
            <rect x="25" y="7" width="4" height="4" fill="#0f5c3e"/>
            <rect x="4" y="22" width="10" height="10" stroke="#0f5c3e" stroke-width="2"/>
            <rect x="7" y="25" width="4" height="4" fill="#0f5c3e"/>
            <path d="M18 6h2v6h-2zm0 10h6v2h-6zm8 4h6v2h-6zm-8 6h4v6h-4zm8 2h6v4h-6z" fill="#0f172a"/>
          </svg>
        </div>
      </div>
    `;
  }

  global.GramTax = {
    getState,
    saveState,
    resetState,
    getSession,
    setSession,
    clearSession,
    calculatePropertyTax,
    formatINR,
    escapeHTML,
    showToast,
    getStatusBadge,
    openModal,
    closeModal,
    renderReceiptMarkup
  };
})(window);
