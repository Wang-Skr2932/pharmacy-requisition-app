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
function buildLineTextMessages_(text) {
  var content = String(text || '').trim();
  if (!content) return [];
  var chunks = [];
  var lines = content.split('\n');
  var current = '';

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if ((current + '\n' + line).length > LINE_API.MAX_TEXT_LEN) {
      if (current) chunks.push(current);
      current = line.length > LINE_API.MAX_TEXT_LEN ? line.slice(0, LINE_API.MAX_TEXT_LEN - 3) + '...' : line;
      if (chunks.length >= LINE_API.MAX_MESSAGES_PER_REQ - 1) break;
    } else {
      current = current ? (current + '\n' + line) : line;
    }
  }
  if (current && chunks.length < LINE_API.MAX_MESSAGES_PER_REQ) {
    chunks.push(current);
  }
  return chunks.map(function (t) { return { type: 'text', text: t }; });
}

/**
 * ส่ง Push Message ไปยัง LINE_TARGET_ID ทั้งหมด
 */
function pushLineText_(text, options) {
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

  var messages = buildLineTextMessages_(text);
  if (!messages.length) return { ok: false, skipped: true, reason: 'ไม่มีข้อความให้ส่ง' };

  var sent = 0;
  var errors = [];
  cfg.targets.forEach(function (to) {
    var res = UrlFetchApp.fetch(LINE_API.PUSH_URL, {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + cfg.token },
      payload: JSON.stringify({ to: to, messages: messages }),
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
    return { ok: false, sentCount: 0, errors: errors };
  }
  return { ok: true, sentCount: sent, errors: errors };
}

/**
 * ตอบกลับผ่าน Reply API (ฟรี ไม่หักโควตา Push รายเดือน)
 */
function replyLineText_(replyToken, text) {
  var cfg = getLineConfig_();
  if (!cfg.token || !replyToken) return false;
  var messages = buildLineTextMessages_(text);
  if (!messages.length) return false;

  var res = UrlFetchApp.fetch(LINE_API.REPLY_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + cfg.token },
    payload: JSON.stringify({ replyToken: replyToken, messages: messages }),
    muteHttpExceptions: true
  });
  return res.getResponseCode() >= 200 && res.getResponseCode() < 300;
}

/* ==================== Notification Formatters ==================== */

function notifyLineRequisitionCreated_(req) {
  var ss = getSpreadsheet_();
  var items = req.items || [];
  var lines = [
    '📋 แจ้งเตือนใบเบิกยาใหม่',
    'เลขที่: ' + req.req_id,
    'วันที่: ' + (req.req_date || todayDate_()),
    'หน่วยงาน: ' + (req.department || CONFIG.DEFAULT_UNIT_NAME),
    'ผู้เบิก: ' + (req.requester || 'ไม่ระบุ'),
    'สถานะ: ' + (req.status || CONFIG.STATUS.PENDING),
    '────────────────',
    'รายการที่เบิก (' + items.length + ' รายการ):'
  ];

  var totalQty = 0;
  items.forEach(function (it, idx) {
    var qty = Number(it.req_qty) || 0;
    totalQty += qty;
    var stockInfo = it.current_stock !== undefined ? (' [คงคลัง ' + it.current_stock + ']') : '';
    lines.push((idx + 1) + '. ' + it.drug_name + ' — เบิก ' + qty + stockInfo);
  });

  lines.push('────────────────');
  lines.push('รวมจำนวนเบิก: ' + totalQty.toLocaleString() + ' หน่วย');
  if (req.note) lines.push('หมายเหตุ: ' + req.note);
  lines.push('ดูข้อมูล: ' + ss.getUrl());

  return pushLineText_(lines.join('\n'));
}

function notifyLineRequisitionById_(reqId) {
  var id = String(reqId || '').trim();
  if (!id) throw new Error('กรุณาระบุเลขที่ใบเบิก');
  var reqs = getRequisitionsWithItems_();
  for (var i = 0; i < reqs.length; i++) {
    if (String(reqs[i].req_id) === id) {
      return notifyLineRequisitionCreated_(reqs[i]);
    }
  }
  throw new Error('ไม่พบใบเบิก: ' + id);
}

function notifyLineRequisitionDispensed_(reqId, approver, items, totalDispensed) {
  var lines = [
    '📦 แจ้งเตือนจ่ายยาแล้ว',
    'เลขที่: ' + reqId,
    'ผู้จ่ายยา: ' + (approver || 'เภสัชกรคลังใหญ่'),
    'รวมจำนวนจ่าย: ' + Number(totalDispensed || 0).toLocaleString() + ' หน่วย'
  ];
  if (Array.isArray(items) && items.length) {
    lines.push('────────────────');
    items.slice(0, 30).forEach(function (it, idx) {
      lines.push((idx + 1) + '. ' + it.drug_name + ' — จ่าย ' + it.dispensed_qty);
    });
    if (items.length > 30) lines.push('...และอีก ' + (items.length - 30) + ' รายการ');
  }
  lines.push('กรุณาตรวจรับยาเข้าคลังย่อยในระบบ');
  return pushLineText_(lines.join('\n'));
}

function notifyLineRequisitionReceived_(reqId, receiver, updatedCount) {
  var msg = [
    '✅ รับยาเข้าคลังย่อยเรียบร้อย',
    'เลขที่: ' + reqId,
    'ผู้ตรวจรับ: ' + (receiver || 'เจ้าหน้าที่คลังย่อย'),
    'อัปเดตสต็อกแล้ว: ' + Number(updatedCount || 0) + ' รายการ'
  ].join('\n');
  return pushLineText_(msg);
}

function buildLowStockSummaryText_() {
  var drugs = getDrugsList_();
  var outList = drugs.filter(function (d) { return d.current_stock <= 0; });
  var lowList = drugs.filter(function (d) { return d.current_stock > 0 && d.current_stock < d.min_stock; });
  var totalSuggest = drugs.reduce(function (s, d) { return s + Math.max(0, d.min_stock - d.current_stock); }, 0);

  var lines = [
    '🚨 สรุปยาต่ำกว่า Min (' + todayDate_() + ')',
    'หมดสต็อก: ' + outList.length + ' รายการ | ต่ำกว่า Min: ' + lowList.length + ' รายการ',
    'รวมควรเบิก: ' + totalSuggest.toLocaleString() + ' หน่วย'
  ];

  if (outList.length) {
    lines.push('────────────────');
    lines.push('🔴 หมดสต็อก (=0):');
    outList.forEach(function (d, i) {
      lines.push((i + 1) + '. ' + d.drug_name + ' (ควรเบิก ' + d.suggested_req + ')');
    });
  }
  if (lowList.length) {
    lines.push('────────────────');
    lines.push('🟡 ต่ำกว่า Min:');
    lowList.forEach(function (d, i) {
      lines.push((i + 1) + '. ' + d.drug_name + ' (เหลือ ' + d.current_stock + '/' + d.min_stock + ' · เบิก ' + d.suggested_req + ')');
    });
  }
  if (!outList.length && !lowList.length) {
    lines.push('✨ ยาทุกรายการเพียงพอตามเกณฑ์ Min');
  }
  return lines.join('\n');
}

function sendLowStockLineSummary() {
  return pushLineText_(buildLowStockSummaryText_());
}

function testLineNotify() {
  var ss = getSpreadsheet_();
  var text = [
    '✅ ทดสอบเชื่อมต่อแจ้งเตือน LINE สำเร็จ!',
    'ระบบ: ' + CONFIG.APP_NAME,
    'Google Sheet: ' + ss.getName(),
    'เวลา: ' + nowIso_(),
    'พิมพ์ "สรุปยา" เพื่อดูยาต่ำกว่า Min ได้ฟรี (ไม่หักโควตา)'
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
    var text = String(ev.message.text || '').trim().toLowerCase();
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
        var lines = [
          '📋 ใบเบิกล่าสุด: ' + latest.req_id,
          'วันที่: ' + latest.req_date + ' | สถานะ: ' + latest.status,
          'ผู้เบิก: ' + (latest.requester || '-'),
          'รวม ' + latest.item_count + ' รายการ (' + latest.total_req_qty + ' หน่วย)'
        ];
        (latest.items || []).slice(0, 20).forEach(function (it, idx) {
          lines.push((idx + 1) + '. ' + it.drug_name + ' — เบิก ' + it.req_qty + (it.dispensed_qty ? ' (จ่าย ' + it.dispensed_qty + ')' : ''));
        });
        replyLineText_(replyToken, lines.join('\n'));
      }
    }
  });

  return { ok: true, handled: events.length };
}
