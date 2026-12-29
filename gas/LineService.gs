/**
 * LineService.gs
 * ระบบแจ้งเตือนรายการเบิกยาผ่าน LINE Messaging API (แทน LINE Notify ที่ยุติให้บริการ 31 มี.ค. 2568)
 *
 * Script Properties ที่ต้องตั้งค่า (Project Settings > Script Properties):
 *   LINE_CHANNEL_ACCESS_TOKEN = Long-lived Channel Access Token จาก LINE Developers Console
 *   LINE_TARGET_ID            = User ID (U...), Group ID (C...) หรือหลายค่าคั่นด้วยคอมมา (,)
 *   LINE_ENABLED              = (ไม่บังคับ) ใส่ false เพื่อปิดแจ้งเตือนชั่วคราว
 *
 * หมายเหตุโควตา (ประเทศไทย):
 *   - แพ็กเกจ Free ส่ง Push ได้ 300 ข้อความ/เดือน (นับตามจำนวนผู้รับในแชท)
 *   - ข้อความตอบกลับแบบ Reply (เมื่อพิมพ์ในแชท เช่น #id, สรุปยา, ใบเบิกล่าสุด) ฟรี ไม่หักโควตา!
 */

var LINE_API = {
  PUSH_URL: 'https://api.line.me/v2/bot/message/push',
  REPLY_URL: 'https://api.line.me/v2/bot/message/reply',
  MAX_TEXT_LEN: 4500,
  MAX_MESSAGES_PER_REQ: 5
};

function getLineConfig_() {
  var props = PropertiesService.getScriptProperties();
  var token = String(props.getProperty('LINE_CHANNEL_ACCESS_TOKEN') || '').trim();
  var targetRaw = String(props.getProperty('LINE_TARGET_ID') || '').trim();
  var enabledFlag = String(props.getProperty('LINE_ENABLED') || 'true').trim().toLowerCase();
  var targets = targetRaw
    ? targetRaw.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
    : [];

  return {
    token: token,
    targets: targets,
    enabled: enabledFlag !== 'false' && !!token && targets.length > 0
  };
}

/**
 * ตัดข้อความยาวให้อยู่ภายในข้อจำกัดของ LINE (<= 4,500 ตัวอักษร/กล่อง และ <= 5 กล่อง)
 */
function buildLineTextMessages_(text, maxMessages) {
  var content = String(text || '').trim();
  if (!content) return [];
  var limit = maxMessages && maxMessages > 0 ? Math.min(maxMessages, LINE_API.MAX_MESSAGES_PER_REQ) : LINE_API.MAX_MESSAGES_PER_REQ;
  var chunks = [];
  var lines = content.split('\n');
  var current = '';

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if ((current + '\n' + line).length > LINE_API.MAX_TEXT_LEN) {
      if (current) chunks.push(current);
      current = line.length > LINE_API.MAX_TEXT_LEN ? line.slice(0, LINE_API.MAX_TEXT_LEN - 3) + '...' : line;
      if (chunks.length >= limit - 1) break;
    } else {
      current = current ? (current + '\n' + line) : line;
    }
  }
  if (current && chunks.length < limit) {
    chunks.push(current);
  }
  return chunks.map(function (t) { return { type: 'text', text: t }; });
}

/**
 * ส่ง Push Message Array ไปยัง LINE_TARGET_ID ทั้งหมด (สูงสุด 5 กล่อง/ครั้ง = นับ 1 ข้อความโควตา/ผู้รับ)
 */
function pushLineMessages_(messages, options) {
  var cfg = getLineConfig_();
  if (!cfg.token) {
    return { ok: false, skipped: true, reason: 'ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN ใน Script Properties' };
  }
  if (!cfg.targets.length) {
    return { ok: false, skipped: true, reason: 'ยังไม่ได้ตั้งค่า LINE_TARGET_ID ใน Script Properties' };
  }
  if (!cfg.enabled && !(options && options.force)) {
    return { ok: false, skipped: true, reason: 'ปิดการแจ้งเตือน LINE อยู่ (LINE_ENABLED=false)' };
  }

  var payloadMsgs = (Array.isArray(messages) ? messages : []).filter(Boolean).slice(0, LINE_API.MAX_MESSAGES_PER_REQ);
  if (!payloadMsgs.length) return { ok: false, skipped: true, reason: 'ไม่มีข้อความให้ส่ง' };

  var sent = 0;
  var errors = [];
  cfg.targets.forEach(function (to) {
    var res = UrlFetchApp.fetch(LINE_API.PUSH_URL, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + cfg.token },
      payload: JSON.stringify({ to: to, messages: payloadMsgs }),
      muteHttpExceptions: true
    });
    var code = res.getResponseCode();
    if (code >= 200 && code < 300) {
      sent++;
    } else {
      errors.push('to=' + to + ' HTTP ' + code + ': ' + res.getContentText());
    }
  });

  if (errors.length && sent === 0) {
    return { ok: false, sentCount: 0, errors: errors, error: errors.join(' | ') };
  }
  return { ok: true, sentCount: sent, errors: errors };
}

/**
 * ส่ง Push Message ข้อความไปยัง LINE_TARGET_ID ทั้งหมด
 */
function pushLineText_(text, options) {
  return pushLineMessages_(buildLineTextMessages_(text), options);
}

/**
 * ตอบกลับผ่าน Reply API ด้วย Message Array (ฟรี ไม่หักโควตา Push รายเดือน)
 */
function replyLineMessages_(replyToken, messages) {
  var cfg = getLineConfig_();
  if (!cfg.token || !replyToken) return false;
  var payloadMsgs = (Array.isArray(messages) ? messages : []).filter(Boolean).slice(0, LINE_API.MAX_MESSAGES_PER_REQ);
  if (!payloadMsgs.length) return false;

  var res = UrlFetchApp.fetch(LINE_API.REPLY_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + cfg.token },
    payload: JSON.stringify({ replyToken: replyToken, messages: payloadMsgs }),
    muteHttpExceptions: true
  });
  return res.getResponseCode() >= 200 && res.getResponseCode() < 300;
}

/**
 * ตอบกลับผ่าน Reply API แบบข้อความ (ฟรี ไม่หักโควตา Push รายเดือน)
 */
function replyLineText_(replyToken, text) {
  return replyLineMessages_(replyToken, buildLineTextMessages_(text));
}

/* ==================== Notification Formatters ==================== */

function getDrugUnitMap_() {
  var map = {};
  try {
    var drugs = getDrugsList_();
    drugs.forEach(function (d) {
      if (d.drug_code) map[String(d.drug_code).trim()] = d.unit || '';
    });
  } catch (_) {}
  return map;
}

function getRequisitionById_(reqId) {
  var target = String(reqId || '').trim().toUpperCase();
  if (!target) return null;
  var reqs = getRequisitionsWithItems_();
  for (var i = 0; i < reqs.length; i++) {
    if (String(reqs[i].req_id || '').trim().toUpperCase() === target) {
      return reqs[i];
    }
  }
  return null;
}

function formatLineNumber_(n) {
  var num = Number(n) || 0;
  return num.toLocaleString('en-US');
}

function ensureRequisitionPdfUrl_(req) {
  if (!req || !req.req_id) return '';
  if (req.pdf_url && /^https?:\/\//i.test(String(req.pdf_url).trim())) {
    return String(req.pdf_url).trim();
  }
  try {
    if (typeof generatePdfReport_ === 'function') {
      var res = generatePdfReport_(req.req_id);
      if (res && res.pdfUrl) {
        req.pdf_url = res.pdfUrl;
        return res.pdfUrl;
      }
    }
  } catch (_) {}
  return '';
}

function buildLinePdfFlexMessage_(req) {
  var pdfUrl = String(req && req.pdf_url || '').trim();
  if (!pdfUrl || !/^https?:\/\//i.test(pdfUrl)) return null;

  var fileName = 'ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม_' + (req.req_id || todayDate_()) + '.pdf';
  return {
    type: 'flex',
    altText: 'ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (' + (req.req_id || '') + ') PDF',
    contents: {
      type: 'bubble',
      size: 'kilo',
      body: {
        type: 'box',
        layout: 'vertical',
        spacing: 'sm',
        contents: [
          {
            type: 'text',
            text: '📄 ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม',
            weight: 'bold',
            size: 'sm',
            color: '#0f766e',
            wrap: true
          },
          {
            type: 'text',
            text: fileName,
            size: 'xs',
            color: '#475569',
            wrap: true
          }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#0f766e',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'เปิดไฟล์ PDF',
              uri: pdfUrl
            }
          }
        ]
      }
    }
  };
}

/**
 * สร้างข้อความแจ้งเตือนใบเบิกยา พร้อมรายการยา จำนวนเบิก และไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (PDF)
 */
function buildRequisitionLineText_(req, options) {
  var opts = options || {};
  var items = Array.isArray(req.items) ? req.items : [];
  var unitMap = opts.unitMap || getDrugUnitMap_();
  var title = opts.title || '📋 ใบเบิกยา';

  var lines = [
    title,
    'เลขที่: ' + req.req_id,
    'วันที่: ' + (req.req_date || todayDate_()),
    'หน่วยงาน: ' + (req.department || CONFIG.DEFAULT_UNIT_NAME),
    'ผู้เบิก: ' + (req.requester || 'ไม่ระบุ'),
    'สถานะ: ' + (req.status || CONFIG.STATUS.PENDING),
    '────────────────',
    'รายการยาที่เบิก (' + items.length + ' รายการ):'
  ];

  if (!items.length) {
    lines.push('(ไม่มีรายการยาในใบเบิกนี้)');
  } else {
    items.forEach(function (it, idx) {
      var reqQty = Number(it.req_qty) || 0;
      var dispQty = Number(it.dispensed_qty) || 0;
      var recvQty = Number(it.received_qty) || 0;

      var unit = it.unit || unitMap[String(it.drug_code || '').trim()] || 'หน่วย';
      var qtyParts = ['เบิก ' + formatLineNumber_(reqQty) + ' ' + unit];
      if (opts.showDispensed) {
        qtyParts.push('จ่าย ' + formatLineNumber_(dispQty) + ' ' + unit);
      }
      if (opts.showReceived) {
        qtyParts.push('รับเข้า ' + formatLineNumber_(recvQty) + ' ' + unit);
      }

      var drugName = String(it.drug_name || it.drug_code || 'ไม่ระบุชื่อยา').trim();
      lines.push((idx + 1) + '. ' + drugName);
      lines.push('   ' + qtyParts.join(' | '));
    });
  }

  lines.push('────────────────');
  if (opts.approver || req.approver) {
    lines.push('ผู้จ่ายยา: ' + (opts.approver || req.approver));
  }
  if (opts.receiver) {
    lines.push('ผู้ตรวจรับ: ' + opts.receiver);
  }
  if (req.note && String(req.note).trim() !== '-') {
    lines.push('หมายเหตุ: ' + req.note);
  }
  if (opts.footer) {
    lines.push(opts.footer);
  }
  if (req.pdf_url) {
    lines.push('ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (PDF):');
    lines.push(req.pdf_url);
  } else {
    lines.push('ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (PDF): กำลังรอสร้างไฟล์');
  }

  return lines.join('\n');
}

function buildRequisitionLineMessages_(req, options) {
  var opts = options || {};
  if (opts.ensurePdf !== false) {
    ensureRequisitionPdfUrl_(req);
  }
  var flexMsg = buildLinePdfFlexMessage_(req);
  var textLimit = flexMsg ? (LINE_API.MAX_MESSAGES_PER_REQ - 1) : LINE_API.MAX_MESSAGES_PER_REQ;
  var msgs = buildLineTextMessages_(buildRequisitionLineText_(req, opts), textLimit);
  if (flexMsg) msgs.push(flexMsg);
  return msgs;
}

function notifyLineRequisitionCreated_(req) {
  return pushLineMessages_(buildRequisitionLineMessages_(req, {
    title: '📋 แจ้งเตือนใบเบิกยาใหม่'
  }));
}

function notifyLineRequisitionById_(reqId, options) {
  var id = String(reqId || '').trim();
  if (!id) throw new Error('กรุณาระบุเลขที่ใบเบิก');
  var req = getRequisitionById_(id);
  if (!req) throw new Error('ไม่พบใบเบิก: ' + id);

  var opts = options || {};
  var hasDispensed = req.status === CONFIG.STATUS.DISPENSED || req.status === CONFIG.STATUS.RECEIVED;
  var hasReceived = req.status === CONFIG.STATUS.RECEIVED;
  return pushLineMessages_(buildRequisitionLineMessages_(req, {
    title: opts.title || '📋 รายการยาตามใบเบิก',
    showDispensed: opts.showDispensed !== undefined ? opts.showDispensed : hasDispensed,
    showReceived: opts.showReceived !== undefined ? opts.showReceived : hasReceived
  }));
}

function notifyLineRequisitionDispensed_(reqId, approver, items, totalDispensed, pdfUrl) {
  var req = getRequisitionById_(reqId) || {
    req_id: reqId,
    req_date: todayDate_(),
    department: CONFIG.DEFAULT_UNIT_NAME,
    requester: '',
    status: CONFIG.STATUS.DISPENSED,
    items: items || []
  };
  if (Array.isArray(items) && items.length) {
    req.items = items;
  }
  if (pdfUrl) req.pdf_url = pdfUrl;
  req.status = CONFIG.STATUS.DISPENSED;
  req.approver = approver || 'เภสัชกรคลังใหญ่';

  return pushLineMessages_(buildRequisitionLineMessages_(req, {
    title: '📦 แจ้งเตือนจ่ายยาแล้ว',
    showDispensed: true,
    approver: req.approver,
    footer: 'กรุณาตรวจรับยาเข้าคลังย่อยในระบบ'
  }));
}

function notifyLineRequisitionReceived_(reqId, receiver, updatedCount, items, pdfUrl) {
  var req = getRequisitionById_(reqId) || {
    req_id: reqId,
    req_date: todayDate_(),
    department: CONFIG.DEFAULT_UNIT_NAME,
    requester: '',
    status: CONFIG.STATUS.RECEIVED,
    items: items || []
  };
  if (Array.isArray(items) && items.length) {
    req.items = items;
  }
  if (pdfUrl) req.pdf_url = pdfUrl;
  req.status = CONFIG.STATUS.RECEIVED;

  return pushLineMessages_(buildRequisitionLineMessages_(req, {
    title: '✅ รับยาเข้าคลังย่อยเรียบร้อย',
    showDispensed: true,
    showReceived: true,
    receiver: receiver || 'เจ้าหน้าที่คลังย่อย',
    footer: 'อัปเดตสต็อกแล้ว: ' + Number(updatedCount || 0) + ' รายการ'
  }));
}

function buildLowStockSummaryText_() {
  var drugs = getDrugsList_();
  var outList = drugs.filter(function (d) { return d.current_stock <= 0; });
  var lowList = drugs.filter(function (d) { return d.current_stock > 0 && d.current_stock < d.min_stock; });
  var totalSuggest = drugs.reduce(function (s, d) { return s + Math.max(0, d.min_stock - d.current_stock); }, 0);

  var lines = [
    '🚨 สรุปยาต่ำกว่า Min (' + todayDate_() + ')',
    'หมดสต็อก: ' + outList.length + ' รายการ | ต่ำกว่า Min: ' + lowList.length + ' รายการ',
    'รวมควรเบิก: ' + formatLineNumber_(totalSuggest) + ' หน่วย'
  ];

  if (outList.length) {
    lines.push('────────────────');
    lines.push('🔴 หมดสต็อก (=0):');
    outList.forEach(function (d, i) {
      var unit = d.unit || 'หน่วย';
      lines.push((i + 1) + '. ' + d.drug_name + ' — ควรเบิก ' + formatLineNumber_(d.suggested_req) + ' ' + unit);
    });
  }
  if (lowList.length) {
    lines.push('────────────────');
    lines.push('🟡 ต่ำกว่า Min:');
    lowList.forEach(function (d, i) {
      var unit = d.unit || 'หน่วย';
      lines.push((i + 1) + '. ' + d.drug_name + ' — เหลือ ' + formatLineNumber_(d.current_stock) + '/' + formatLineNumber_(d.min_stock) + ' (ควรเบิก ' + formatLineNumber_(d.suggested_req) + ' ' + unit + ')');
    });
  }
  if (!outList.length && !lowList.length) {
    lines.push('✨ ยาทุกรายการเพียงพอตามเกณฑ์ Min');
  }
  return lines.join('\n');
}

function buildRecentRequisitionsListText_() {
  var reqs = getRequisitionsWithItems_();
  if (!reqs.length) {
    return 'ยังไม่มีใบเบิกยาในระบบครับ';
  }
  var lines = [
    '📋 รายการใบเบิกยาล่าสุด (พิมพ์เลขที่ใบเบิกเพื่อดูรายการยา):'
  ];
  reqs.slice(0, 10).forEach(function (r, idx) {
    var count = r.item_count || (r.items ? r.items.length : 0);
    lines.push((idx + 1) + '. ' + r.req_id + ' (' + r.status + ') — ' + count + ' รายการ');
  });
  return lines.join('\n');
}

function sendLowStockLineSummary() {
  return pushLineText_(buildLowStockSummaryText_());
}

function sendLatestRequisitionLine() {
  var reqs = getRequisitionsWithItems_();
  if (!reqs.length) {
    return { ok: false, skipped: true, reason: 'ยังไม่มีใบเบิกยาในระบบ' };
  }
  return notifyLineRequisitionById_(reqs[0].req_id);
}

function testLineNotify() {
  var ss = getSpreadsheet_();
  var text = [
    '✅ ทดสอบเชื่อมต่อแจ้งเตือน LINE สำเร็จ!',
    'ระบบ: ' + CONFIG.APP_NAME,
    'Google Sheet: ' + ss.getName(),
    'เวลา: ' + nowIso_(),
    'คำสั่งฟรี (ไม่หักโควตา):',
    '- พิมพ์ "ใบเบิกล่าสุด" เพื่อดูรายการยาและไฟล์ PDF ใบล่าสุด',
    '- พิมพ์เลขที่ใบเบิก เช่น "REQ-20261225-001" เพื่อดูตามใบเบิก',
    '- พิมพ์ "ใบเบิก" เพื่อดูรายการเลขที่ใบเบิกล่าสุด',
    '- พิมพ์ "สรุปยา" เพื่อดูยาต่ำกว่า Min'
  ].join('\n');
  return pushLineText_(text, { force: true });
}

/* ==================== LINE Webhook (ฟรี Reply Commands + หา Group ID) ==================== */

function handleLineWebhook_(body) {
  var events = body.events || [];
  if (!events.length) {
    // LINE กดปุ่ม Verify Webhook จะส่ง events: []
    return { ok: true, verified: true };
  }

  events.forEach(function (ev) {
    if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text') return;
    var rawText = String(ev.message.text || '').trim();
    var text = rawText.toLowerCase();
    var replyToken = ev.replyToken;
    var src = ev.source || {};
    var targetId = src.groupId || src.roomId || src.userId || '';

    if (text === '#id' || text === 'id' || text === 'เช็กid') {
      var kind = src.groupId ? 'Group ID' : (src.roomId ? 'Room ID' : 'User ID');
      replyLineText_(replyToken, '🆔 ' + kind + ' ของแชทนี้:\n' + targetId + '\n\nนำค่านี้ไปใส่ใน Apps Script > Project Settings > Script Properties > LINE_TARGET_ID');
    } else if (text === 'สรุปยา' || text === 'ยาหมด' || text === 'ต่ำกว่าmin' || text === 'เช็กสต็อก') {
      replyLineText_(replyToken, buildLowStockSummaryText_());
    } else if (text === 'ใบเบิกล่าสุด') {
      var reqs = getRequisitionsWithItems_();
      if (!reqs.length) {
        replyLineText_(replyToken, 'ยังไม่มีใบเบิกยาในระบบครับ');
      } else {
        var latest = reqs[0];
        var showDisp = latest.status === CONFIG.STATUS.DISPENSED || latest.status === CONFIG.STATUS.RECEIVED;
        var showRecv = latest.status === CONFIG.STATUS.RECEIVED;
        replyLineMessages_(replyToken, buildRequisitionLineMessages_(latest, {
          title: '📋 ใบเบิกล่าสุด',
          showDispensed: showDisp,
          showReceived: showRecv
        }));
      }
    } else if (text === 'ใบเบิก' || text === 'รายการใบเบิก') {
      replyLineText_(replyToken, buildRecentRequisitionsListText_());
    } else {
      var reqMatch = rawText.match(/(?:ใบเบิก|ดูใบเบิก)?\s*(REQ-\d{8}-\d+)/i);
      if (reqMatch && reqMatch[1]) {
        var found = getRequisitionById_(reqMatch[1]);
        if (!found) {
          replyLineText_(replyToken, 'ไม่พบใบเบิกเลขที่ ' + reqMatch[1].toUpperCase() + ' ในระบบครับ');
        } else {
          replyLineMessages_(replyToken, buildRequisitionLineMessages_(found, {
            title: '📋 รายการยาตามใบเบิก',
            showDispensed: found.status === CONFIG.STATUS.DISPENSED || found.status === CONFIG.STATUS.RECEIVED,
            showReceived: found.status === CONFIG.STATUS.RECEIVED
          }));
        }
      }
    }
  });

  return { ok: true, handled: events.length };
}
