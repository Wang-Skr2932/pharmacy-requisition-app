/* ระบบเบิกยาฝ่ายเภสัชกรรม — Web App (Offline Demo + Live Google Apps Script API) */
(() => {
  'use strict';

  const STORAGE_KEY = 'pharmacy_req_app_state_v1';
  const CONFIG_KEY = 'pharmacy_req_app_config_v1';

  const SEED_DRUGS = [
    { seq: 1, drug_code: '0703163', drug_name: '*Albendazole suspension 100mg/5ml 20ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 50, current_stock: 0, active: true },
    { seq: 2, drug_code: '1808021', drug_name: '*Aluminium & Magnesium susp  240 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 180, current_stock: 100, active: true },
    { seq: 3, drug_code: '0701141', drug_name: '*Amoxy+Clavulanate 457 mg suspensions syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 144, current_stock: 48, active: true },
    { seq: 4, drug_code: '0703021', drug_name: '*Amoxycillin dry 250mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100, active: true },
    { seq: 5, drug_code: '0703023', drug_name: '*Amoxycillin dry syrup 125mg/5ml 60ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100, active: true },
    { seq: 6, drug_code: '701064', drug_name: '*Azithromycin syrup.200 mg/5ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 48, current_stock: 24, active: true },
    { seq: 7, drug_code: '2707001', drug_name: '*Baby-lyte 100 sachets syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ซอง/กล่อง', min_stock: 72, current_stock: 70, active: true },
    { seq: 8, drug_code: '2703081', drug_name: '*Calcium polystyreneSulfonate100sach(kalimte)syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ซอง/กล่อง', min_stock: 5, current_stock: 3, active: true },
    { seq: 9, drug_code: '2611032', drug_name: '*Carbocysteine 250 mg/5ml 60 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100, active: true },
    { seq: 10, drug_code: '2611033', drug_name: '*Carminative mixture 180 ml. syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 80, current_stock: 0, active: true },
    { seq: 11, drug_code: '701065', drug_name: '*Cetirizine diHCL syr 5mg/5ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 100, current_stock: 0, active: true },
    { seq: 12, drug_code: '0601012', drug_name: '*Chlorpheniramine maleate 2mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 250, current_stock: 50, active: true },
    { seq: 13, drug_code: '0704002', drug_name: '*Dicloxacillin dry 62.5mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 150, active: true },
    { seq: 14, drug_code: '1808053', drug_name: '*Domperidone suspension 1 mg/ml 30 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 0, active: true },
    { seq: 15, drug_code: '0703112', drug_name: '*Erythromycin 125mg/5ml dry syrup 60 ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 200, active: true },
    { seq: 16, drug_code: '1103002', drug_name: '*Ferrous fumarate drop 15 ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด (Drop)', min_stock: 48, current_stock: 48, active: true },
    { seq: 17, drug_code: '2611091', drug_name: '*Glyceryl Gluconate 100 mg/5ml syrub', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100, active: true },
    { seq: 18, drug_code: '1802084', drug_name: '*Hyoscine-n-butyl Br 5 mg./5ml 30 ml. syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 150, current_stock: 100, active: true },
    { seq: 19, drug_code: '0201032', drug_name: '*Ibuprofen suspension 100mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 150, active: true },
    { seq: 20, drug_code: '1808124', drug_name: '*Lactulose 100ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 150, current_stock: 48, active: true },
    { seq: 21, drug_code: '1808121', drug_name: '*Magnesium hydroxide(MOM) 60 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 100, current_stock: 50, active: true },
    { seq: 22, drug_code: '2903054', drug_name: '*Multivitamin dry syr 60ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 100, current_stock: 50, active: true },
    { seq: 23, drug_code: '1807161', drug_name: '*O R S 6.975 g 50sach. Syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ซอง/กล่อง', min_stock: 96, current_stock: 96, active: true },
    { seq: 24, drug_code: '0203014', drug_name: '*Paracetamol syr 120mg/5ml 60ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 500, current_stock: 50, active: true },
    { seq: 25, drug_code: '2702083', drug_name: '*Potassium cloride  6.67meq/5ml syrup 240ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 55, current_stock: 55, active: true },
    { seq: 26, drug_code: '2601084', drug_name: '*Salbutamol syrup 60 ml.', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 0, active: true },
    { seq: 27, drug_code: '180861', drug_name: '*Simethicone suspension 15 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 72, current_stock: 48, active: true },
    { seq: 28, drug_code: '2611052', drug_name: '*ยาแก้ไอผสมมะขามป้อม 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 288, current_stock: 144, active: true }
  ];

  const state = {
    activeTab: 'inventory',
    stockFilter: 'all',
    reqFilter: 'all',
    search: '',
    drugs: [],
    requisitions: [],
    transactions: [],
    basket: {}, // { [drug_code]: req_qty }
    editingDrugCode: null,
    fulfillContext: null, // { mode: 'dispense'|'receive', reqId }
    gasUrl: '',
    gasToken: ''
  };

  /* ==================== Init ==================== */
  function init() {
    loadConfig();
    loadLocalState();
    bindEvents();
    document.getElementById('req-date').value = todayIso();
    renderAll();

    if (state.gasUrl) {
      updateConnectionBadge(true);
      syncFromGas({ silent: true });
    }
  }

  function loadConfig() {
    try {
      const cfg = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
      state.gasUrl = (cfg.gasUrl || '').trim();
      state.gasToken = (cfg.gasToken || '').trim();
    } catch (_) {}
  }

  function saveConfig() {
    localStorage.setItem(CONFIG_KEY, JSON.stringify({ gasUrl: state.gasUrl, gasToken: state.gasToken }));
  }

  function loadLocalState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.drugs) && saved.drugs.length) {
        state.drugs = saved.drugs;
        state.requisitions = saved.requisitions || [];
        state.transactions = saved.transactions || [];
        return;
      }
    } catch (_) {}
    resetDemoData(false);
  }

  function persistLocalState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      drugs: state.drugs,
      requisitions: state.requisitions,
      transactions: state.transactions
    }));
  }

  function resetDemoData(notify = true) {
    state.drugs = SEED_DRUGS.map((d) => ({ ...d, updated_at: nowIso() }));
    state.requisitions = [];
    state.transactions = [];
    state.basket = {};
    persistLocalState();
    renderAll();
    if (notify) toast('รีเซ็ตข้อมูลตั้งต้น 28 รายการจาก Excel เรียบร้อยแล้ว', 'success');
  }

  /* ==================== GAS API Client ==================== */
  function formatGasError(data, action) {
    const raw = (data && (
      data.error ||
      data.reason ||
      (Array.isArray(data.errors) && data.errors.length ? data.errors.join(' | ') : '')
    )) || 'เกิดข้อผิดพลาดจาก GAS API';

    if (String(raw).includes('ไม่รู้จัก POST action') && (action === 'sendRequisitionLine' || action === 'sendLatestRequisitionLine')) {
      return `${raw} — กรุณาอัปเดตโค้ด Google Apps Script (gas/) แล้วกด Deploy > Manage deployments > New version`;
    }
    return raw;
  }

  async function gasGet(action) {
    const url = new URL(state.gasUrl);
    url.searchParams.set('action', action);
    if (state.gasToken) url.searchParams.set('token', state.gasToken);
    const res = await fetch(url.toString(), { method: 'GET' });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${res.status}) — ตรวจสอบ Web App URL (/exec) และสิทธิ์การเข้าถึง Anyone`);
    }
    if (!data.ok) throw new Error(formatGasError(data, action));
    return data;
  }

  async function gasPost(payload) {
    const body = { ...payload };
    if (state.gasToken) body.token = state.gasToken;
    // ใช้ text/plain เพื่อหลีกเลี่ยง CORS preflight OPTIONS กับ Google Apps Script
    const res = await fetch(state.gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });
    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch (_) {
      throw new Error(`เซิร์ฟเวอร์ตอบกลับไม่ใช่ JSON (HTTP ${res.status}) — ตรวจสอบ Web App URL (/exec) และสิทธิ์การเข้าถึง Anyone`);
    }
    if (!data.ok) throw new Error(formatGasError(data, body.action));
    return data;
  }

  async function syncFromGas({ silent = false } = {}) {
    if (!state.gasUrl) return;
    try {
      const data = await gasGet('getBootstrap');
      state.drugs = (data.drugs || []).map((d) => ({ ...d }));
      state.requisitions = data.requisitions || [];
      state.transactions = (data.transactions || []).map(normalizeTxFromSheet);
      persistLocalState();
      updateConnectionBadge(true);
      renderAll();
      if (!silent) toast('ซิงค์ข้อมูลจาก Google Sheets สำเร็จ', 'success');
    } catch (err) {
      updateConnectionBadge(false);
      toast('เชื่อมต่อ GAS ไม่สำเร็จ: ' + err.message, 'error');
    }
  }

  function normalizeTxFromSheet(row) {
    return {
      tx_id: row.Transaction_ID || row.tx_id || '',
      timestamp: row['วันที่เวลา'] || row.timestamp || '',
      type: row['ประเภท'] || row.type || '',
      ref_id: row['เลขที่อ้างอิง'] || row.ref_id || '',
      drug_code: row['รหัสยา'] || row.drug_code || '',
      drug_name: row['รายการเวชภัณฑ์'] || row.drug_name || '',
      delta: Number(row['จำนวนเปลี่ยนแปลง'] ?? row.delta ?? 0),
      before: Number(row['คงคลังก่อน'] ?? row.before ?? 0),
      after: Number(row['คงคลังหลัง'] ?? row.after ?? 0),
      actor: row['ผู้ดำเนินการ'] || row.actor || ''
    };
  }

  function updateConnectionBadge(live) {
    const badge = document.getElementById('connection-badge');
    const syncBtn = document.getElementById('btn-sync');
    if (live && state.gasUrl) {
      badge.textContent = 'เชื่อมต่อ Google Sheets แล้ว';
      badge.classList.add('live');
      syncBtn.classList.remove('hidden');
    } else {
      badge.textContent = 'โหมดทดลอง (Offline)';
      badge.classList.remove('live');
      syncBtn.classList.add('hidden');
    }
  }

  /* ==================== Helpers ==================== */
  function suggestedQty(drug) {
    return Math.max(0, (Number(drug.min_stock) || 0) - (Number(drug.current_stock) || 0));
  }

  function stockStatus(drug) {
    const cur = Number(drug.current_stock) || 0;
    const min = Number(drug.min_stock) || 0;
    if (cur <= 0) return { key: 'out', label: 'หมดสต็อก', badge: 'badge-danger', barColor: '#dc2626' };
    if (cur < min) return { key: 'below', label: 'ต่ำกว่า Min', badge: 'badge-warning', barColor: '#d97706' };
    return { key: 'ok', label: 'ปกติ', badge: 'badge-success', barColor: '#16a34a' };
  }

  function reqStatusBadge(status) {
    if (status === 'รับเข้าคลังแล้ว') return 'badge-success';
    if (status === 'จ่ายแล้ว') return 'badge-info';
    if (status === 'รอจ่าย') return 'badge-warning';
    return 'badge-muted';
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString('th-TH');
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function todayIso() {
    const d = new Date();
    const tzOff = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOff).toISOString().slice(0, 10);
  }

  function nowIso() {
    const d = new Date();
    const tzOff = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOff).toISOString().slice(0, 19).replace('T', ' ');
  }

  function generateLocalReqId() {
    const ymd = todayIso().replace(/-/g, '');
    const prefix = `REQ-${ymd}-`;
    let max = 0;
    state.requisitions.forEach((r) => {
      if (String(r.req_id).startsWith(prefix)) {
        const n = parseInt(String(r.req_id).slice(prefix.length), 10);
        if (!isNaN(n) && n > max) max = n;
      }
    });
    return prefix + String(max + 1).padStart(3, '0');
  }

  function toast(message, kind = '') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ` ${kind}` : '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, kind === 'error' ? 8000 : 3500);
  }

  function openModal(id) {
    document.getElementById(id).classList.add('open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  /* ==================== Rendering ==================== */
  function renderAll() {
    renderKpis();
    renderInventory();
    renderRequisitions();
    renderTransactions();
    renderActionBar();
    document.getElementById('count-drugs').textContent = state.drugs.length;
    document.getElementById('count-reqs').textContent = state.requisitions.length;
    document.getElementById('count-tx').textContent = state.transactions.length;
  }

  function renderKpis() {
    const total = state.drugs.length;
    let out = 0;
    let below = 0;
    let suggestSum = 0;
    state.drugs.forEach((d) => {
      const st = stockStatus(d);
      if (st.key === 'out') { out++; below++; }
      else if (st.key === 'below') below++;
      suggestSum += suggestedQty(d);
    });
    document.getElementById('kpi-total').textContent = formatNum(total);
    document.getElementById('kpi-out').textContent = formatNum(out);
    document.getElementById('kpi-below').textContent = formatNum(below);
    document.getElementById('kpi-suggest-sum').textContent = formatNum(suggestSum);
  }

  function renderInventory() {
    const tbody = document.getElementById('inventory-tbody');
    const q = state.search.trim().toLowerCase();

    const filtered = state.drugs.filter((d) => {
      const st = stockStatus(d);
      if (state.stockFilter === 'out' && st.key !== 'out') return false;
      if (state.stockFilter === 'below' && st.key === 'ok') return false;
      if (state.stockFilter === 'ok' && st.key !== 'ok') return false;
      if (q) {
        return d.drug_code.toLowerCase().includes(q) || d.drug_name.toLowerCase().includes(q);
      }
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="10" class="empty-state"><p>ไม่พบรายการยาตามเงื่อนไขที่ค้นหา</p></td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((d) => {
      const st = stockStatus(d);
      const sug = suggestedQty(d);
      const basketVal = state.basket[d.drug_code];
      const isSelected = basketVal !== undefined && Number(basketVal) > 0;
      const pct = d.min_stock > 0 ? Math.min(100, Math.round((d.current_stock / d.min_stock) * 100)) : 100;

      return `
        <tr class="${isSelected ? 'row-selected' : ''}" data-code="${esc(d.drug_code)}">
          <td class="center">
            <input type="checkbox" class="row-check" data-code="${esc(d.drug_code)}" ${isSelected ? 'checked' : ''} aria-label="เลือก ${esc(d.drug_name)}" />
          </td>
          <td class="center mono">${esc(d.seq)}</td>
          <td class="mono">${esc(d.drug_code)}</td>
          <td>
            <div class="drug-name">${esc(d.drug_name)}</div>
            <div class="drug-meta">${esc(d.unit || 'ขวด')} · ${esc(d.category || 'ยาน้ำ/เวชภัณฑ์เด็ก')}</div>
          </td>
          <td class="center"><span class="badge ${st.badge}">${st.label}</span></td>
          <td class="num mono">${formatNum(d.min_stock)}</td>
          <td class="num">
            <input type="number" min="0" class="qty-input stock-input" data-code="${esc(d.drug_code)}" value="${esc(d.current_stock)}" aria-label="คงคลัง ${esc(d.drug_name)}" />
            <div class="stock-bar"><span style="width:${pct}%;background:${st.barColor}"></span></div>
          </td>
          <td class="num mono" style="font-weight:700;color:${sug > 0 ? 'var(--primary)' : 'var(--text-muted)'}">${formatNum(sug)}</td>
          <td class="num">
            <input type="number" min="0" class="qty-input req-input" data-code="${esc(d.drug_code)}" value="${isSelected ? esc(basketVal) : ''}" placeholder="${sug > 0 ? sug : '0'}" aria-label="จำนวนเบิก ${esc(d.drug_name)}" />
          </td>
          <td class="center">
            <button type="button" class="btn btn-ghost btn-sm btn-edit-drug" data-code="${esc(d.drug_code)}" title="แก้ไขรายการยา">แก้ไข</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderActionBar() {
    const entries = Object.entries(state.basket).filter(([, qty]) => Number(qty) > 0);
    const totalQty = entries.reduce((sum, [, qty]) => sum + Number(qty), 0);
    document.getElementById('bar-item-count').textContent = formatNum(entries.length);
    document.getElementById('bar-total-qty').textContent = formatNum(totalQty);
    document.getElementById('action-bar').classList.toggle('visible', entries.length > 0 && state.activeTab === 'inventory');
  }

  function renderRequisitions() {
    const wrap = document.getElementById('req-list');
    const list = state.requisitions.filter((r) => state.reqFilter === 'all' || r.status === state.reqFilter);

    if (!list.length) {
      wrap.innerHTML = '<div class="empty-state"><p>ยังไม่มีใบเบิกยา — เลือกรายการยาในแท็บ "คลังยา & เบิกยา" เพื่อสร้างใบเบิกแรกของคุณ</p></div>';
      return;
    }

    wrap.innerHTML = list.map((r) => {
      const canDispense = r.status === 'รอจ่าย' || r.status === 'ฉบับร่าง';
      const canReceive = r.status === 'จ่ายแล้ว' || r.status === 'รอจ่าย';
      return `
        <article class="req-card">
          <div class="req-card-top">
            <div>
              <div class="req-id">${esc(r.req_id)}</div>
              <div class="req-meta">${esc(r.req_date)} · ${esc(r.department)} · ผู้เบิก: ${esc(r.requester || '-')}</div>
              ${r.note ? `<div class="req-meta">หมายเหตุ: ${esc(r.note)}</div>` : ''}
            </div>
            <span class="badge ${reqStatusBadge(r.status)}">${esc(r.status)}</span>
          </div>
          <div class="req-stats">
            <span>รายการ: <strong>${formatNum(r.item_count || (r.items ? r.items.length : 0))}</strong></span>
            <span>รวมเบิก: <strong>${formatNum(r.total_req_qty)}</strong></span>
            <span>รวมจ่าย: <strong>${formatNum(r.total_dispensed_qty)}</strong></span>
            ${r.approver ? `<span>ผู้จ่าย: <strong>${esc(r.approver)}</strong></span>` : ''}
          </div>
          <div class="req-actions">
            ${canDispense ? `<button type="button" class="btn btn-secondary btn-sm btn-dispense" data-id="${esc(r.req_id)}">บันทึกจ่ายยา</button>` : ''}
            ${canReceive ? `<button type="button" class="btn btn-primary btn-sm btn-receive" data-id="${esc(r.req_id)}">รับเข้าคลัง (+สต็อก)</button>` : ''}
            <button type="button" class="btn btn-secondary btn-sm btn-print-req" data-id="${esc(r.req_id)}">พิมพ์ใบเบิก A4</button>
            <button type="button" class="btn btn-secondary btn-sm btn-copy-line" data-id="${esc(r.req_id)}">คัดลอกข้อความ LINE</button>
            ${state.gasUrl ? `<button type="button" class="btn btn-secondary btn-sm btn-send-line" data-id="${esc(r.req_id)}">ส่งเข้า LINE</button>` : ''}
            ${state.gasUrl ? `<button type="button" class="btn btn-secondary btn-sm btn-gas-pdf" data-id="${esc(r.req_id)}">สร้าง PDF ลง Drive</button>` : ''}
            ${r.pdf_url ? `<a class="btn btn-ghost btn-sm" href="${esc(r.pdf_url)}" target="_blank" rel="noopener">เปิดไฟล์ PDF ↗</a>` : ''}
          </div>
        </article>
      `;
    }).join('');
  }

  function renderTransactions() {
    const tbody = document.getElementById('tx-tbody');
    if (!state.transactions.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="empty-state"><p>ยังไม่มีความเคลื่อนไหวสต็อก — ระบบจะบันทึกอัตโนมัติเมื่อปรับยอดหรือรับยาเข้าคลัง</p></td></tr>';
      return;
    }

    tbody.innerHTML = state.transactions.map((tx) => {
      const badge = tx.type === 'รับเข้า' ? 'badge-success' : (tx.type === 'จ่ายออก' ? 'badge-warning' : 'badge-info');
      const sign = tx.delta > 0 ? `+${formatNum(tx.delta)}` : formatNum(tx.delta);
      const color = tx.delta > 0 ? 'var(--success)' : (tx.delta < 0 ? 'var(--danger)' : 'var(--text-muted)');
      return `
        <tr>
          <td class="mono">${esc(tx.timestamp)}</td>
          <td class="center"><span class="badge ${badge}">${esc(tx.type)}</span></td>
          <td class="mono">${esc(tx.ref_id)}</td>
          <td class="mono">${esc(tx.drug_code)}</td>
          <td>${esc(tx.drug_name)}</td>
          <td class="num mono" style="font-weight:700;color:${color}">${sign}</td>
          <td class="num mono">${formatNum(tx.before)}</td>
          <td class="num mono">${formatNum(tx.after)}</td>
          <td>${esc(tx.actor || '-')}</td>
        </tr>
      `;
    }).join('');
  }

  /* ==================== Events ==================== */
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        state.activeTab = tab;
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        ['inventory', 'requisitions', 'transactions', 'integrations'].forEach((t) => {
          document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tab);
        });
        renderActionBar();
      });
    });

    // Search & Filters
    document.getElementById('search-input').addEventListener('input', (e) => {
      state.search = e.target.value;
      renderInventory();
    });

    document.querySelectorAll('#stock-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.stockFilter = btn.dataset.filter;
        document.querySelectorAll('#stock-filters .pill').forEach((b) => b.classList.toggle('active', b === btn));
        renderInventory();
      });
    });

    document.querySelectorAll('#req-filters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reqFilter = btn.dataset.reqFilter;
        document.querySelectorAll('#req-filters .pill').forEach((b) => b.classList.toggle('active', b === btn));
        renderRequisitions();
      });
    });

    // Inventory table delegation
    const invBody = document.getElementById('inventory-tbody');
    invBody.addEventListener('change', (e) => {
      const target = e.target;
      const code = target.dataset.code;
      if (!code) return;

      if (target.classList.contains('row-check')) {
        const drug = state.drugs.find((d) => d.drug_code === code);
        if (target.checked) {
          const sug = suggestedQty(drug);
          state.basket[code] = sug > 0 ? sug : 10;
        } else {
          delete state.basket[code];
        }
        renderInventory();
        renderActionBar();
      } else if (target.classList.contains('stock-input')) {
        handleInlineStockChange(code, Math.max(0, parseInt(target.value, 10) || 0));
      } else if (target.classList.contains('req-input')) {
        const val = Math.max(0, parseInt(target.value, 10) || 0);
        if (val > 0) state.basket[code] = val;
        else delete state.basket[code];
        renderInventory();
        renderActionBar();
      }
    });

    invBody.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-edit-drug');
      if (btn) openDrugModal(btn.dataset.code);
    });

    // Top inventory actions
    document.getElementById('btn-autofill-below').addEventListener('click', () => {
      let count = 0;
      state.drugs.forEach((d) => {
        const sug = suggestedQty(d);
        if (sug > 0) {
          state.basket[d.drug_code] = sug;
          count++;
        }
      });
      renderInventory();
      renderActionBar();
      toast(`เติมรายการยาที่ต่ำกว่า Min จำนวน ${count} รายการแล้ว`, 'success');
    });

    const clearBasket = () => {
      state.basket = {};
      renderInventory();
      renderActionBar();
    };
    document.getElementById('btn-clear-basket').addEventListener('click', clearBasket);
    document.getElementById('btn-bar-clear').addEventListener('click', clearBasket);
    document.getElementById('btn-add-drug').addEventListener('click', () => openDrugModal(null));

    // Create requisition modal
    document.getElementById('btn-open-create-req').addEventListener('click', openCreateReqModal);
    document.getElementById('form-create-req').addEventListener('submit', handleCreateRequisition);

    // Requisitions list actions
    document.getElementById('req-list').addEventListener('click', (e) => {
      const dispBtn = e.target.closest('.btn-dispense');
      const recvBtn = e.target.closest('.btn-receive');
      const printBtn = e.target.closest('.btn-print-req');
      const copyLineBtn = e.target.closest('.btn-copy-line');
      const sendLineBtn = e.target.closest('.btn-send-line');
      const pdfBtn = e.target.closest('.btn-gas-pdf');
      if (dispBtn) openFulfillModal('dispense', dispBtn.dataset.id);
      if (recvBtn) openFulfillModal('receive', recvBtn.dataset.id);
      if (printBtn) printRequisition(printBtn.dataset.id);
      if (copyLineBtn) handleCopyLineText(copyLineBtn.dataset.id);
      if (sendLineBtn) handleSendRequisitionLine(sendLineBtn.dataset.id, sendLineBtn);
      if (pdfBtn) handleGenerateGasPdf(pdfBtn.dataset.id, pdfBtn);
    });

    document.getElementById('btn-submit-fulfill').addEventListener('click', handleSubmitFulfill);
    document.getElementById('form-drug').addEventListener('submit', handleSaveDrug);

    // Settings
    const openSettings = () => {
      document.getElementById('setting-gas-url').value = state.gasUrl;
      document.getElementById('setting-gas-token').value = state.gasToken;
      openModal('modal-settings');
    };
    document.getElementById('btn-open-settings').addEventListener('click', openSettings);
    document.getElementById('btn-open-settings-2').addEventListener('click', openSettings);
    document.getElementById('form-settings').addEventListener('submit', handleSaveSettings);
    document.getElementById('btn-sync').addEventListener('click', () => syncFromGas());
    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      resetDemoData(true);
      closeModal('modal-settings');
    });

    // Print & Exports
    document.getElementById('btn-print-stock').addEventListener('click', () => printRequisition(null));
    document.getElementById('btn-export-drugs-csv').addEventListener('click', exportDrugsMasterCsv);
    document.getElementById('btn-download-master-csv').addEventListener('click', exportDrugsMasterCsv);
    document.getElementById('btn-download-report-csv').addEventListener('click', exportPrintReportCsv);
    document.getElementById('btn-export-reqs-csv').addEventListener('click', exportRequisitionsCsv);

    document.getElementById('btn-copy-webhook').addEventListener('click', async () => {
      const txt = document.getElementById('appsheet-snippet').textContent;
      try {
        await navigator.clipboard.writeText(txt);
        toast('คัดลอก Webhook JSON แล้ว', 'success');
      } catch (_) {
        toast('กรุณาคัดลอกข้อความด้วยตนเอง');
      }
    });

    const callLineAction = async (action, okMsg) => {
      if (!state.gasUrl) {
        toast('กรุณาตั้งค่าเชื่อมต่อ GAS Web App URL ก่อนส่งแจ้งเตือน LINE', 'error');
        openSettings();
        return;
      }
      try {
        const res = await gasPost({ action });
        if (res.skipped) toast('ข้ามการส่ง LINE: ' + (res.reason || 'ยังไม่ได้ตั้งค่า Token/Target ID'), 'error');
        else toast(okMsg, 'success');
      } catch (err) {
        toast('ส่งแจ้งเตือน LINE ไม่สำเร็จ: ' + err.message, 'error');
      }
    };
    document.getElementById('btn-test-line').addEventListener('click', () => callLineAction('testLine', 'ส่งข้อความทดสอบเข้า LINE สำเร็จ!'));
    document.getElementById('btn-send-latest-line').addEventListener('click', () => callLineAction('sendLatestRequisitionLine', 'ส่งใบเบิกยาล่าสุดเข้า LINE สำเร็จ!'));
    document.getElementById('btn-send-lowstock-line').addEventListener('click', () => callLineAction('sendLowStockLine', 'ส่งสรุปยาต่ำกว่า Min เข้า LINE สำเร็จ!'));

    // Close modals
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
    });
  }

  /* ==================== Handlers ==================== */
  async function handleInlineStockChange(code, newStock) {
    const drug = state.drugs.find((d) => d.drug_code === code);
    if (!drug) return;
    const prev = Number(drug.current_stock) || 0;
    if (prev === newStock) return;

    drug.current_stock = newStock;
    drug.updated_at = nowIso();
    state.transactions.unshift({
      tx_id: 'TX-' + Date.now(),
      timestamp: nowIso(),
      type: 'ปรับยอด',
      ref_id: 'COUNT-' + todayIso(),
      drug_code: drug.drug_code,
      drug_name: drug.drug_name,
      delta: newStock - prev,
      before: prev,
      after: newStock,
      actor: 'เจ้าหน้าที่'
    });
    persistLocalState();
    renderAll();

    if (state.gasUrl) {
      try {
        await gasPost({ action: 'adjustStock', drug_code: code, new_stock: newStock, actor: 'Web App' });
        toast(`อัปเดตยอด ${code} ลง Google Sheets แล้ว`, 'success');
      } catch (err) {
        toast('ซิงค์ยอดไม่สำเร็จ: ' + err.message, 'error');
      }
    }
  }

  function openCreateReqModal() {
    const items = getSelectedBasketItems();
    if (!items.length) return;
    const sum = items.reduce((s, it) => s + it.req_qty, 0);
    document.getElementById('modal-req-count').textContent = formatNum(items.length);
    document.getElementById('modal-req-sum').textContent = formatNum(sum);
    document.getElementById('modal-req-preview').innerHTML = `
      <table>
        <thead><tr><th>รหัสยา</th><th>รายการเวชภัณฑ์</th><th class="num">คงคลัง</th><th class="num">เบิก</th></tr></thead>
        <tbody>
          ${items.map((it) => `<tr><td class="mono">${esc(it.drug_code)}</td><td>${esc(it.drug_name)}</td><td class="num mono">${formatNum(it.current_stock)}</td><td class="num mono" style="font-weight:700;color:var(--primary)">${formatNum(it.req_qty)}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
    openModal('modal-create-req');
  }

  function getSelectedBasketItems() {
    return Object.entries(state.basket)
      .filter(([, q]) => Number(q) > 0)
      .map(([code, qty]) => {
        const d = state.drugs.find((x) => x.drug_code === code);
        if (!d) return null;
        return {
          seq: d.seq,
          drug_code: d.drug_code,
          drug_name: d.drug_name,
          min_stock: d.min_stock,
          current_stock: d.current_stock,
          req_qty: Number(qty),
          dispensed_qty: 0,
          received_qty: 0
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.seq - b.seq);
  }

  async function handleCreateRequisition(e) {
    e.preventDefault();
    const items = getSelectedBasketItems();
    if (!items.length) return;

    const payload = {
      req_date: document.getElementById('req-date').value,
      department: document.getElementById('req-dept').value.trim(),
      requester: document.getElementById('req-requester').value.trim(),
      note: document.getElementById('req-note').value.trim(),
      status: 'รอจ่าย',
      items
    };

    try {
      if (state.gasUrl) {
        const res = await gasPost({ action: 'createRequisition', ...payload });
        state.requisitions = res.requisitions || state.requisitions;
        toast(`สร้างใบเบิก ${res.req_id} ใน Google Sheets สำเร็จ`, 'success');
        if (res.line_notify && !res.line_notify.ok) {
          const detail = res.line_notify.reason || res.line_notify.error || (Array.isArray(res.line_notify.errors) ? res.line_notify.errors.join(' | ') : '');
          if (detail) toast('ส่งแจ้งเตือน LINE ไม่สำเร็จ: ' + detail, 'error');
        }
      } else {
        const reqId = generateLocalReqId();
        const totalReq = items.reduce((s, it) => s + it.req_qty, 0);
        state.requisitions.unshift({
          req_id: reqId,
          ...payload,
          item_count: items.length,
          total_req_qty: totalReq,
          total_dispensed_qty: 0,
          approver: '',
          pdf_url: ''
        });
        toast(`สร้างใบเบิก ${reqId} สำเร็จ (โหมดทดลอง)`, 'success');
      }

      state.basket = {};
      persistLocalState();
      closeModal('modal-create-req');
      document.querySelector('[data-tab="requisitions"]').click();
      renderAll();
    } catch (err) {
      toast('สร้างใบเบิกไม่สำเร็จ: ' + err.message, 'error');
    }
  }

  function openFulfillModal(mode, reqId) {
    const req = state.requisitions.find((r) => r.req_id === reqId);
    if (!req) return;
    state.fulfillContext = { mode, reqId };

    document.getElementById('title-fulfill').textContent = mode === 'dispense'
      ? `บันทึกการจ่ายยา — ${reqId}`
      : `รับยาเข้าคลังย่อย (+สต็อก) — ${reqId}`;
    document.getElementById('fulfill-actor-label').textContent = mode === 'dispense' ? 'ชื่อผู้จ่ายยา / เภสัชกร' : 'ชื่อผู้ตรวจรับ';
    document.getElementById('fulfill-actor').value = mode === 'dispense' ? (req.approver || 'เภสัชกรคลังใหญ่') : 'เจ้าหน้าที่คลังย่อย';
    document.getElementById('btn-submit-fulfill').textContent = mode === 'dispense' ? 'ยืนยันการจ่ายยา' : 'ยืนยันรับเข้าและบวกสต็อก';

    document.getElementById('fulfill-table-wrap').innerHTML = `
      <table>
        <thead>
          <tr>
            <th>รหัสยา</th>
            <th>รายการเวชภัณฑ์</th>
            <th class="num">จำนวนเบิก</th>
            <th class="num">${mode === 'dispense' ? 'จำนวนจ่าย' : 'จำนวนรับเข้า'}</th>
          </tr>
        </thead>
        <tbody>
          ${(req.items || []).map((it) => {
            const def = mode === 'dispense'
              ? (it.dispensed_qty > 0 ? it.dispensed_qty : it.req_qty)
              : (it.received_qty > 0 ? it.received_qty : (it.dispensed_qty > 0 ? it.dispensed_qty : it.req_qty));
            return `
              <tr>
                <td class="mono">${esc(it.drug_code)}</td>
                <td>${esc(it.drug_name)}</td>
                <td class="num mono">${formatNum(it.req_qty)}</td>
                <td class="num"><input type="number" min="0" class="qty-input fulfill-qty" data-code="${esc(it.drug_code)}" value="${esc(def)}" /></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
    openModal('modal-fulfill');
  }

  async function handleSubmitFulfill() {
    if (!state.fulfillContext) return;
    const { mode, reqId } = state.fulfillContext;
    const req = state.requisitions.find((r) => r.req_id === reqId);
    if (!req) return;
    const actor = document.getElementById('fulfill-actor').value.trim() || 'เจ้าหน้าที่';
    const qtyInputs = Array.from(document.querySelectorAll('.fulfill-qty'));
    const qtyMap = {};
    qtyInputs.forEach((inp) => { qtyMap[inp.dataset.code] = Math.max(0, parseInt(inp.value, 10) || 0); });

    try {
      if (mode === 'dispense') {
        const itemsPayload = (req.items || []).map((it) => ({ drug_code: it.drug_code, dispensed_qty: qtyMap[it.drug_code] ?? it.req_qty }));
        if (state.gasUrl) {
          await gasPost({ action: 'dispenseRequisition', req_id: reqId, approver: actor, items: itemsPayload });
          await syncFromGas({ silent: true });
        } else {
          let sum = 0;
          (req.items || []).forEach((it) => {
            it.dispensed_qty = qtyMap[it.drug_code] ?? it.req_qty;
            sum += it.dispensed_qty;
          });
          req.total_dispensed_qty = sum;
          req.approver = actor;
          req.status = 'จ่ายแล้ว';
          req.dispensed_date = nowIso();
          persistLocalState();
          renderAll();
        }
        toast(`บันทึกจ่ายยาใบเบิก ${reqId} สำเร็จ`, 'success');
      } else {
        const itemsPayload = (req.items || []).map((it) => ({ drug_code: it.drug_code, received_qty: qtyMap[it.drug_code] ?? (it.dispensed_qty || it.req_qty) }));
        if (state.gasUrl) {
          await gasPost({ action: 'receiveRequisition', req_id: reqId, receiver: actor, items: itemsPayload });
          await syncFromGas({ silent: true });
        } else {
          (req.items || []).forEach((it) => {
            const recv = qtyMap[it.drug_code] ?? (it.dispensed_qty || it.req_qty);
            it.received_qty = recv;
            if (recv > 0) {
              const d = state.drugs.find((x) => x.drug_code === it.drug_code);
              if (d) {
                const before = Number(d.current_stock) || 0;
                d.current_stock = before + recv;
                d.updated_at = nowIso();
                state.transactions.unshift({
                  tx_id: 'TX-' + Date.now() + Math.floor(Math.random() * 99),
                  timestamp: nowIso(),
                  type: 'รับเข้า',
                  ref_id: reqId,
                  drug_code: d.drug_code,
                  drug_name: d.drug_name,
                  delta: recv,
                  before,
                  after: d.current_stock,
                  actor
                });
              }
            }
          });
          req.status = 'รับเข้าคลังแล้ว';
          req.received_date = nowIso();
          persistLocalState();
          renderAll();
        }
        toast(`รับยาเข้าคลังตามใบเบิก ${reqId} และบวกสต็อกแล้ว`, 'success');
      }
      closeModal('modal-fulfill');
    } catch (err) {
      toast('ดำเนินการไม่สำเร็จ: ' + err.message, 'error');
    }
  }

  function openDrugModal(code) {
    state.editingDrugCode = code;
    const drug = code ? state.drugs.find((d) => d.drug_code === code) : null;
    document.getElementById('title-drug').textContent = drug ? `แก้ไขรายการยา — ${drug.drug_code}` : 'เพิ่มรายการยาใหม่';
    document.getElementById('drug-code').value = drug ? drug.drug_code : '';
    document.getElementById('drug-code').disabled = !!drug;
    document.getElementById('drug-name').value = drug ? drug.drug_name : '';
    document.getElementById('drug-unit').value = drug ? drug.unit : 'ขวด';
    document.getElementById('drug-min').value = drug ? drug.min_stock : 100;
    document.getElementById('drug-stock').value = drug ? drug.current_stock : 0;
    document.getElementById('drug-category').value = drug ? drug.category : 'ยาน้ำ/เวชภัณฑ์เด็ก';
    openModal('modal-drug');
  }

  async function handleSaveDrug(e) {
    e.preventDefault();
    const drug = {
      drug_code: document.getElementById('drug-code').value.trim(),
      drug_name: document.getElementById('drug-name').value.trim(),
      unit: document.getElementById('drug-unit').value.trim(),
      min_stock: Math.max(0, parseInt(document.getElementById('drug-min').value, 10) || 0),
      current_stock: Math.max(0, parseInt(document.getElementById('drug-stock').value, 10) || 0),
      category: document.getElementById('drug-category').value.trim() || 'ยาน้ำ/เวชภัณฑ์เด็ก',
      active: true
    };
    const existing = state.drugs.find((d) => d.drug_code === drug.drug_code);
    drug.seq = existing ? existing.seq : state.drugs.length + 1;

    try {
      if (state.gasUrl) {
        const res = await gasPost({ action: 'saveDrug', drug });
        state.drugs = res.drugs || state.drugs;
      } else {
        if (existing) {
          Object.assign(existing, drug, { updated_at: nowIso() });
        } else {
          state.drugs.push({ ...drug, updated_at: nowIso() });
        }
      }
      persistLocalState();
      renderAll();
      closeModal('modal-drug');
      toast(`บันทึกรายการยา ${drug.drug_code} เรียบร้อยแล้ว`, 'success');
    } catch (err) {
      toast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    state.gasUrl = document.getElementById('setting-gas-url').value.trim();
    state.gasToken = document.getElementById('setting-gas-token').value.trim();
    saveConfig();
    if (!state.gasUrl) {
      updateConnectionBadge(false);
      closeModal('modal-settings');
      toast('สลับกลับเป็นโหมดทดลอง (Offline) แล้ว');
      return;
    }
    try {
      await gasGet('ping');
      updateConnectionBadge(true);
      await syncFromGas({ silent: true });
      closeModal('modal-settings');
      toast('เชื่อมต่อ Google Apps Script สำเร็จ!', 'success');
    } catch (err) {
      updateConnectionBadge(false);
      toast('ไม่สามารถเชื่อมต่อ URL นี้ได้: ' + err.message, 'error');
    }
  }

  async function handleGenerateGasPdf(reqId, btn) {
    const oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'กำลังสร้าง PDF...';
    try {
      const res = await gasPost({ action: 'generatePdf', req_id: reqId });
      const req = state.requisitions.find((r) => r.req_id === reqId);
      if (req && res.pdfUrl) req.pdf_url = res.pdfUrl;
      renderRequisitions();
      toast('สร้างไฟล์ PDF บน Google Drive สำเร็จ!', 'success');
      if (res.pdfUrl) window.open(res.pdfUrl, '_blank', 'noopener');
    } catch (err) {
      toast('สร้าง PDF ไม่สำเร็จ: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  function formatRequisitionLineText(req) {
    const items = Array.isArray(req.items) ? req.items : [];
    const unitMap = {};
    state.drugs.forEach((d) => {
      if (d.drug_code) unitMap[String(d.drug_code).trim()] = d.unit || '';
    });
    const showDisp = req.status === 'จ่ายแล้ว' || req.status === 'รับเข้าคลังแล้ว';
    const showRecv = req.status === 'รับเข้าคลังแล้ว';

    const lines = [
      '📋 รายการยาตามใบเบิก',
      `เลขที่: ${req.req_id}`,
      `วันที่: ${req.req_date || todayIso()}`,
      `หน่วยงาน: ${req.department || 'คลังยาย่อย / ห้องจ่ายยา'}`,
      `ผู้เบิก: ${req.requester || 'ไม่ระบุ'}`,
      `สถานะ: ${req.status || 'รอจ่าย'}`,
      '────────────────',
      `รายการยาที่เบิก (${items.length} รายการ):`
    ];

    if (!items.length) {
      lines.push('(ไม่มีรายการยาในใบเบิกนี้)');
    } else {
      items.forEach((it, idx) => {
        const reqQty = Number(it.req_qty) || 0;
        const dispQty = Number(it.dispensed_qty) || 0;
        const recvQty = Number(it.received_qty) || 0;
        const unit = it.unit || unitMap[String(it.drug_code || '').trim()] || 'หน่วย';
        const parts = [`เบิก ${formatNum(reqQty)} ${unit}`];
        if (showDisp) parts.push(`จ่าย ${formatNum(dispQty)} ${unit}`);
        if (showRecv) parts.push(`รับเข้า ${formatNum(recvQty)} ${unit}`);
        lines.push(`${idx + 1}. ${String(it.drug_name || it.drug_code || 'ไม่ระบุชื่อยา').trim()}`);
        lines.push(`   ${parts.join(' | ')}`);
      });
    }

    lines.push('────────────────');
    if (req.approver) lines.push(`ผู้จ่ายยา: ${req.approver}`);
    if (req.note && String(req.note).trim() !== '-') lines.push(`หมายเหตุ: ${req.note}`);
    if (req.pdf_url) {
      lines.push('ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (PDF):');
      lines.push(req.pdf_url);
    } else {
      lines.push('ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (PDF): กำลังรอสร้างไฟล์');
    }

    return lines.join('\n');
  }

  async function handleCopyLineText(reqId) {
    const req = state.requisitions.find((r) => r.req_id === reqId);
    if (!req) return;
    const text = formatRequisitionLineText(req);
    try {
      await navigator.clipboard.writeText(text);
      toast(`คัดลอกข้อความใบเบิก ${reqId} สำหรับวางใน LINE แล้ว`, 'success');
    } catch (_) {
      window.prompt('คัดลอกข้อความด้านล่างไปวางใน LINE:', text);
    }
  }

  async function handleSendRequisitionLine(reqId, btn) {
    if (!state.gasUrl) {
      toast('กรุณาตั้งค่าเชื่อมต่อ GAS Web App URL ก่อนส่งแจ้งเตือน LINE', 'error');
      return;
    }
    const oldText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'กำลังส่ง...';
    try {
      const res = await gasPost({ action: 'sendRequisitionLine', req_id: reqId });
      if (res.skipped) {
        toast('ข้ามการส่ง LINE: ' + (res.reason || 'ยังไม่ได้ตั้งค่า Token/Target ID'), 'error');
      } else {
        toast(`ส่งรายการใบเบิก ${reqId} เข้า LINE สำเร็จ!`, 'success');
      }
    } catch (err) {
      toast('ส่งแจ้งเตือน LINE ไม่สำเร็จ: ' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  /* ==================== Print (Official A4 Form matching Excel) ==================== */
  function printRequisition(reqId) {
    const req = reqId ? state.requisitions.find((r) => r.req_id === reqId) : null;
    const rows = req
      ? (req.items || []).map((it, idx) => ({
          seq: it.seq || idx + 1,
          date: req.req_date || todayIso(),
          code: it.drug_code,
          name: it.drug_name,
          min: it.min_stock,
          cur: it.current_stock,
          reqQty: it.req_qty,
          disp: it.dispensed_qty || '',
          recv: it.received_qty || ''
        }))
      : state.drugs.map((d, idx) => ({
          seq: d.seq || idx + 1,
          date: todayIso(),
          code: d.drug_code,
          name: d.drug_name,
          min: d.min_stock,
          cur: d.current_stock,
          reqQty: suggestedQty(d),
          disp: '',
          recv: ''
        }));

    const totalMin = rows.reduce((s, x) => s + (Number(x.min) || 0), 0);
    const totalCur = rows.reduce((s, x) => s + (Number(x.cur) || 0), 0);
    const totalReq = rows.reduce((s, x) => s + (Number(x.reqQty) || 0), 0);

    document.getElementById('print-area').innerHTML = `
      <div class="print-title">ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม</div>
      <div class="print-sub">
        <span>เลขที่ใบเบิก: ${esc(req ? req.req_id : 'รายงานสรุปสต็อก')}</span>
        <span>หน่วยงาน: ${esc(req ? req.department : 'คลังยาย่อย / ห้องจ่ายยา')}</span>
        <span>วันที่: ${esc(req ? req.req_date : todayIso())}</span>
      </div>
      <table class="print-table">
        <thead>
          <tr>
            <th>ลำดับที่</th><th>วันที่</th><th>รหัสยา</th><th>รายการเวชภัณฑ์</th>
            <th>รับเข้า</th><th>Min</th><th>คงคลัง</th><th>จำนวนเบิก</th><th>จำนวนจ่าย</th><th>จำนวนรับเข้า</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r) => `
            <tr>
              <td class="center">${esc(r.seq)}</td>
              <td class="center">${esc(r.date)}</td>
              <td class="center">${esc(r.code)}</td>
              <td>${esc(r.name)}</td>
              <td class="center"></td>
              <td class="num">${formatNum(r.min)}</td>
              <td class="num">${formatNum(r.cur)}</td>
              <td class="num" style="font-weight:700">${formatNum(r.reqQty)}</td>
              <td class="num">${r.disp !== '' ? formatNum(r.disp) : ''}</td>
              <td class="num">${r.recv !== '' ? formatNum(r.recv) : ''}</td>
            </tr>
          `).join('')}
          <tr style="font-weight:700;background:#f7f7f7">
            <td colspan="5" style="text-align:right">รวมทั้งหมด (${rows.length} รายการ)</td>
            <td class="num">${formatNum(totalMin)}</td>
            <td class="num">${formatNum(totalCur)}</td>
            <td class="num">${formatNum(totalReq)}</td>
            <td></td><td></td>
          </tr>
        </tbody>
      </table>
      <div class="print-sign">
        <div><div class="sign-line"></div>ผู้เบิก (${esc(req ? req.requester : '............................')})</div>
        <div><div class="sign-line"></div>ผู้จ่ายยา (${esc(req && req.approver ? req.approver : '............................')})</div>
        <div><div class="sign-line"></div>ผู้รับเข้า (............................)</div>
      </div>
    `;
    window.print();
  }

  /* ==================== CSV Exports (UTF-8 BOM) ==================== */
  function downloadCsv(filename, rows) {
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`ดาวน์โหลด ${filename} แล้ว`, 'success');
  }

  function exportDrugsMasterCsv() {
    const rows = [['รหัสยา', 'ลำดับที่', 'รายการเวชภัณฑ์', 'หมวดหมู่', 'หน่วยนับ', 'Min', 'คงคลัง', 'จำนวนที่ควรเบิก', 'สถานะสต็อก', 'ใช้งาน', 'อัปเดตล่าสุด']];
    state.drugs.forEach((d) => {
      rows.push([d.drug_code, d.seq, d.drug_name, d.category, d.unit, d.min_stock, d.current_stock, suggestedQty(d), stockStatus(d).label, d.active !== false ? 'TRUE' : 'FALSE', d.updated_at || '']);
    });
    downloadCsv('Drugs_Master.csv', rows);
  }

  function exportPrintReportCsv() {
    const rows = [
      ['', '', 'ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม', '', '', '', '', '', '', ''],
      ['ลำดับที่', 'วันที่', 'รหัสยา', 'รายการเวชภัณฑ์', 'รับเข้า', 'Min', 'คงคลัง', 'จำนวนเบิก', 'จำนวนจ่าย', 'จำนวนรับเข้า']
    ];
    state.drugs.forEach((d) => {
      rows.push([d.seq, todayIso(), d.drug_code, d.drug_name, '', d.min_stock, d.current_stock, suggestedQty(d), '', '']);
    });
    downloadCsv(`ใบเบิกยา_${todayIso()}.csv`, rows);
  }

  function exportRequisitionsCsv() {
    const rows = [['เลขที่ใบเบิก', 'วันที่เบิก', 'หน่วยงาน/คลังย่อย', 'ผู้เบิก', 'สถานะ', 'จำนวนรายการ', 'รวมจำนวนเบิก', 'รวมจำนวนจ่าย', 'ผู้อนุมัติ/จ่าย', 'หมายเหตุ']];
    state.requisitions.forEach((r) => {
      rows.push([r.req_id, r.req_date, r.department, r.requester, r.status, r.item_count, r.total_req_qty, r.total_dispensed_qty, r.approver || '', r.note || '']);
    });
    downloadCsv(`Requisitions_${todayIso()}.csv`, rows);
  }

  init();
})();
