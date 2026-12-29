/**
 * Code.gs
 * REST API (doGet / doPost) และ Webhook Endpoint สำหรับ:
 *   1. เว็บแอปฯ (web/index.html บน GitHub Pages หรือเปิดภายในองค์กร)
 *   2. AppSheet Automation Bots (ส่ง POST JSON มาเพื่ออัปเดตสต็อก/สร้าง PDF)
 *
 * การตั้งค่าความปลอดภัย (แนะนำ):
 *   Apps Script > Project Settings > Script Properties > เพิ่ม API_TOKEN
 *   หากไม่ตั้งค่า API_TOKEN ระบบจะเปิดให้ทดสอบได้ทันที
 */

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = params.action || '';

    if (!action) {
      return buildApiStatusPage_();
    }

    assertToken_(params.token);

    switch (action) {
      case 'ping':
        return jsonResponse_({ ok: true, app: CONFIG.APP_NAME, timestamp: nowIso_() });
      case 'getBootstrap':
        return jsonResponse_(getBootstrapData_());
      case 'getDrugs':
        return jsonResponse_({ ok: true, drugs: getDrugsList_() });
      case 'getRequisitions':
        return jsonResponse_({ ok: true, requisitions: getRequisitionsWithItems_() });
      default:
        return jsonResponse_({ ok: false, error: 'ไม่รู้จัก action: ' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = parseRequestBody_(e);

    // รองรับ Webhook จาก LINE Messaging API (verification ping events: [] และคำสั่งฟรี #id / สรุปยา / ใบเบิกล่าสุด)
    if (body && Array.isArray(body.events)) {
      return jsonResponse_(handleLineWebhook_(body));
    }

    assertToken_(body.token || (e && e.parameter && e.parameter.token));

    var action = body.action || '';
    var result;

    switch (action) {
      case 'setupDatabase':
        result = setupDatabase();
        break;
      case 'saveDrug':
        result = saveDrug_(body.drug || body);
        break;
      case 'adjustStock':
        result = adjustStock_(body);
        break;
      case 'createRequisition':
        result = createRequisition_(body);
        break;
      case 'updateRequisitionStatus':
        result = updateRequisitionStatus_(body);
        break;
      case 'dispenseRequisition':
        result = dispenseRequisition_(body);
        break;
      case 'receiveRequisition':
        result = receiveRequisition_(body);
        break;
      case 'generatePdf':
        result = generatePdfReport_(body.req_id || body.reqId || null);
        break;
      case 'testLine':
        result = testLineNotify();
        break;
      case 'sendLowStockLine':
        result = sendLowStockLineSummary();
        break;
      case 'sendRequisitionLine':
        result = notifyLineRequisitionById_(body.req_id || body.reqId || body['เลขที่ใบเบิก']);
        break;
      case 'sendLatestRequisitionLine':
        result = sendLatestRequisitionLine();
        break;
      // สำหรับ AppSheet Webhook ที่ใช้ชื่อ event
      case 'appsheet_dispense':
        result = dispenseRequisition_(body);
        break;
      case 'appsheet_receive':
        result = receiveRequisition_(body);
        break;
      case 'appsheet_pdf':
        result = generatePdfReport_(body.req_id || body['เลขที่ใบเบิก'] || null);
        break;
      case 'appsheet_notify_new':
        result = notifyLineRequisitionById_(body.req_id || body['เลขที่ใบเบิก']);
        break;
      default:
        throw new Error('ไม่รู้จัก POST action: ' + action);
    }

    return jsonResponse_(result);
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message || String(err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

/* ==================== Core Data Queries ==================== */

function getBootstrapData_() {
  var ss = getSpreadsheet_();
  // หากยังไม่เคยตั้งค่าชีต ให้ติดตั้งให้อัตโนมัติครั้งแรก
  if (!ss.getSheetByName(CONFIG.SHEETS.DRUGS)) {
    setupDatabase();
  }
  return {
    ok: true,
    app: CONFIG.APP_NAME,
    reportTitle: CONFIG.REPORT_TITLE,
    spreadsheetName: ss.getName(),
    updatedAt: nowIso_(),
    drugs: getDrugsList_(),
    requisitions: getRequisitionsWithItems_(),
    transactions: readTableObjects_(ss.getSheetByName(CONFIG.SHEETS.TRANSACTIONS)).slice(-100).reverse()
  };
}

function getDrugsList_() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(CONFIG.SHEETS.DRUGS);
  var rows = readTableObjects_(sheet);
  return rows.map(function (r, idx) {
    var minS = Number(r['Min']) || 0;
    var curS = Number(r['คงคลัง']) || 0;
    return {
      drug_code: String(r['รหัสยา']).trim(),
      seq: Number(r['ลำดับที่']) || idx + 1,
      drug_name: String(r['รายการเวชภัณฑ์'] || ''),
      category: String(r['หมวดหมู่'] || 'ยาน้ำ/เวชภัณฑ์เด็ก'),
      unit: String(r['หน่วยนับ'] || 'ขวด'),
      min_stock: minS,
      current_stock: curS,
      suggested_req: Math.max(0, minS - curS),
      stock_status: computeStockStatus_(minS, curS),
      active: r['ใช้งาน'] !== false && String(r['ใช้งาน']).toUpperCase() !== 'FALSE',
      updated_at: String(r['อัปเดตล่าสุด'] || '')
    };
  });
}

function getRequisitionsWithItems_() {
  var ss = getSpreadsheet_();
  var reqRows = readTableObjects_(ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS));
  var itemRows = readTableObjects_(ss.getSheetByName(CONFIG.SHEETS.REQ_ITEMS));

  var itemsByReq = {};
  itemRows.forEach(function (it) {
    var id = String(it['เลขที่ใบเบิก']);
    if (!itemsByReq[id]) itemsByReq[id] = [];
    itemsByReq[id].push({
      item_id: String(it['รหัสรายการ']),
      req_id: id,
      seq: Number(it['ลำดับที่']) || 0,
      drug_code: String(it['รหัสยา']),
      drug_name: String(it['รายการเวชภัณฑ์']),
      min_stock: Number(it['Min']) || 0,
      current_stock: Number(it['คงคลังก่อนเบิก']) || 0,
      req_qty: Number(it['จำนวนเบิก']) || 0,
      dispensed_qty: Number(it['จำนวนจ่าย']) || 0,
      received_qty: Number(it['จำนวนรับเข้า']) || 0,
      note: String(it['หมายเหตุรายการ'] || '')
    });
  });

  return reqRows.map(function (r) {
    var id = String(r['เลขที่ใบเบิก']);
    return {
      req_id: id,
      req_date: String(r['วันที่เบิก'] || ''),
      department: String(r['หน่วยงาน/คลังย่อย'] || CONFIG.DEFAULT_UNIT_NAME),
      requester: String(r['ผู้เบิก'] || ''),
      status: String(r['สถานะ'] || CONFIG.STATUS.PENDING),
      item_count: Number(r['จำนวนรายการ']) || 0,
      total_req_qty: Number(r['รวมจำนวนเบิก']) || 0,
      total_dispensed_qty: Number(r['รวมจำนวนจ่าย']) || 0,
      approver: String(r['ผู้อนุมัติ/จ่าย'] || ''),
      dispensed_date: String(r['วันที่จ่าย'] || ''),
      received_date: String(r['วันที่รับเข้า'] || ''),
      note: String(r['หมายเหตุ'] || ''),
      pdf_url: String(r['ลิงก์ PDF'] || ''),
      items: itemsByReq[id] || []
    };
  }).reverse();
}

/* ==================== Mutations ==================== */

function saveDrug_(drug) {
  var code = String(drug.drug_code || '').trim();
  if (!code) throw new Error('กรุณาระบุรหัสยา');

  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(CONFIG.SHEETS.DRUGS);
  var rowIdx = findRowByColumnValue_(sheet, 1, code);
  var minS = Math.max(0, Number(drug.min_stock) || 0);
  var curS = Math.max(0, Number(drug.current_stock) || 0);
  var now = nowIso_();

  if (rowIdx > 0) {
    var prevStock = Number(sheet.getRange(rowIdx, 7).getValue()) || 0;
    sheet.getRange(rowIdx, 1, 1, 11).setValues([[
      code,
      Number(drug.seq) || (rowIdx - 1),
      String(drug.drug_name || sheet.getRange(rowIdx, 3).getValue()),
      String(drug.category || sheet.getRange(rowIdx, 4).getValue()),
      String(drug.unit || sheet.getRange(rowIdx, 5).getValue()),
      minS,
      curS,
      '=MAX(0, F' + rowIdx + '-G' + rowIdx + ')',
      '=IF(G' + rowIdx + '<=0,"หมดสต็อก",IF(G' + rowIdx + '<F' + rowIdx + ',"ต่ำกว่า Min","ปกติ"))',
      drug.active !== false,
      now
    ]]);
    sheet.getRange(rowIdx, 1).setNumberFormat('@');
    if (prevStock !== curS) {
      appendTransaction_(ss, CONFIG.TX_TYPE.ADJUST, 'EDIT-' + todayDate_(), code, drug.drug_name || '', curS - prevStock, prevStock, curS, drug.actor || 'ระบบ', 'แก้ไขยอดคงคลัง');
    }
  } else {
    var nextRow = sheet.getLastRow() + 1;
    var nextSeq = Number(drug.seq) || (nextRow - 1);
    sheet.getRange(nextRow, 1).setNumberFormat('@');
    sheet.getRange(nextRow, 1, 1, 11).setValues([[
      code,
      nextSeq,
      String(drug.drug_name || ''),
      String(drug.category || 'ยาน้ำ/เวชภัณฑ์เด็ก'),
      String(drug.unit || 'ขวด'),
      minS,
      curS,
      '=MAX(0, F' + nextRow + '-G' + nextRow + ')',
      '=IF(G' + nextRow + '<=0,"หมดสต็อก",IF(G' + nextRow + '<F' + nextRow + ',"ต่ำกว่า Min","ปกติ"))',
      true,
      now
    ]]);
    appendTransaction_(ss, CONFIG.TX_TYPE.RECEIVE, 'NEW-DRUG', code, drug.drug_name || '', curS, 0, curS, drug.actor || 'ระบบ', 'เพิ่มรายการยาใหม่');
  }

  return { ok: true, drug_code: code, drugs: getDrugsList_() };
}

function adjustStock_(payload) {
  var code = String(payload.drug_code || '').trim();
  if (!code) throw new Error('กรุณาระบุรหัสยา');
  var newStock = Number(payload.new_stock);
  if (isNaN(newStock) || newStock < 0) throw new Error('ยอดคงคลังต้องเป็นตัวเลข >= 0');

  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(CONFIG.SHEETS.DRUGS);
  var rowIdx = findRowByColumnValue_(sheet, 1, code);
  if (rowIdx < 0) throw new Error('ไม่พบรหัสยา: ' + code);

  var prevStock = Number(sheet.getRange(rowIdx, 7).getValue()) || 0;
  var name = String(sheet.getRange(rowIdx, 3).getValue());
  sheet.getRange(rowIdx, 7).setValue(newStock);
  sheet.getRange(rowIdx, 11).setValue(nowIso_());

  appendTransaction_(ss, CONFIG.TX_TYPE.ADJUST, 'COUNT-' + todayDate_(), code, name, newStock - prevStock, prevStock, newStock, payload.actor || 'เจ้าหน้าที่', payload.note || 'ตรวจนับสต็อก');
  return { ok: true, drug_code: code, previous: prevStock, current: newStock };
}

function createRequisition_(payload) {
  var items = payload.items || [];
  if (!items.length) throw new Error('กรุณาเลือกรายการยาอย่างน้อย 1 รายการ');

  var ss = getSpreadsheet_();
  var reqSheet = ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS);
  var itemSheet = ss.getSheetByName(CONFIG.SHEETS.REQ_ITEMS);

  var reqId = payload.req_id || generateReqId_(reqSheet);
  var reqDate = payload.req_date || todayDate_();
  var status = payload.status || CONFIG.STATUS.PENDING;
  var totalReq = 0;

  var validItems = items.filter(function (it) { return Number(it.req_qty) > 0; });
  if (!validItems.length) throw new Error('ต้องมีอย่างน้อย 1 รายการที่จำนวนเบิกมากกว่า 0');

  var itemRows = validItems.map(function (it, idx) {
    var qty = Math.max(0, Number(it.req_qty) || 0);
    totalReq += qty;
    return [
      reqId + '-' + String(idx + 1).padStart(2, '0'),
      reqId,
      it.seq || idx + 1,
      String(it.drug_code),
      String(it.drug_name || ''),
      Number(it.min_stock) || 0,
      Number(it.current_stock) || 0,
      qty,
      0,
      0,
      String(it.note || '')
    ];
  });

  var startItemRow = itemSheet.getLastRow() + 1;
  itemSheet.getRange(startItemRow, 1, itemRows.length, 2).setNumberFormat('@');
  itemSheet.getRange(startItemRow, 4, itemRows.length, 1).setNumberFormat('@');
  itemSheet.getRange(startItemRow, 1, itemRows.length, 11).setValues(itemRows);

  var nextReqRow = reqSheet.getLastRow() + 1;
  reqSheet.getRange(nextReqRow, 1).setNumberFormat('@');
  reqSheet.getRange(nextReqRow, 1, 1, 13).setValues([[
    reqId,
    reqDate,
    String(payload.department || CONFIG.DEFAULT_UNIT_NAME),
    String(payload.requester || 'ไม่ระบุ'),
    status,
    itemRows.length,
    totalReq,
    0,
    '',
    '',
    '',
    String(payload.note || ''),
    ''
  ]]);

  var pdfUrl = '';
  try {
    var pdfRes = generatePdfReport_(reqId);
    pdfUrl = pdfRes && pdfRes.pdfUrl ? pdfRes.pdfUrl : '';
  } catch (pdfErr) {
    buildPrintReportSheet_(ss, reqId, null);
  }

  var lineNotify = { ok: false, skipped: true };
  try {
    lineNotify = notifyLineRequisitionCreated_({
      req_id: reqId,
      req_date: reqDate,
      department: String(payload.department || CONFIG.DEFAULT_UNIT_NAME),
      requester: String(payload.requester || 'ไม่ระบุ'),
      status: status,
      note: String(payload.note || ''),
      pdf_url: pdfUrl,
      items: validItems
    });
  } catch (err) {
    lineNotify = { ok: false, error: err.message || String(err) };
  }

  return {
    ok: true,
    req_id: reqId,
    total_items: itemRows.length,
    total_req_qty: totalReq,
    pdf_url: pdfUrl,
    line_notify: lineNotify,
    requisitions: getRequisitionsWithItems_()
  };
}

function updateRequisitionStatus_(payload) {
  var reqId = String(payload.req_id || payload['เลขที่ใบเบิก'] || '').trim();
  if (!reqId) throw new Error('กรุณาระบุเลขที่ใบเบิก');
  var ss = getSpreadsheet_();
  var reqSheet = ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS);
  var rowIdx = findRowByColumnValue_(reqSheet, 1, reqId);
  if (rowIdx < 0) throw new Error('ไม่พบใบเบิก: ' + reqId);
  if (payload.status) reqSheet.getRange(rowIdx, 5).setValue(String(payload.status));
  if (payload.note !== undefined) reqSheet.getRange(rowIdx, 12).setValue(String(payload.note));
  return { ok: true, req_id: reqId, status: payload.status };
}

function dispenseRequisition_(payload) {
  var reqId = String(payload.req_id || payload['เลขที่ใบเบิก'] || '').trim();
  if (!reqId) throw new Error('กรุณาระบุเลขที่ใบเบิก');

  var ss = getSpreadsheet_();
  var reqSheet = ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS);
  var itemSheet = ss.getSheetByName(CONFIG.SHEETS.REQ_ITEMS);

  var reqRowIdx = findRowByColumnValue_(reqSheet, 1, reqId);
  if (reqRowIdx < 0) throw new Error('ไม่พบใบเบิก: ' + reqId);

  var itemMap = {};
  if (Array.isArray(payload.items)) {
    payload.items.forEach(function (x) {
      itemMap[String(x.drug_code)] = Number(x.dispensed_qty);
    });
  }

  var lastItemRow = itemSheet.getLastRow();
  var totalDispensed = 0;
  var dispensedItems = [];
  if (lastItemRow >= 2) {
    var values = itemSheet.getRange(2, 1, lastItemRow - 1, 11).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][1]) === reqId) {
        var code = String(values[i][3]);
        var drugName = String(values[i][4]);
        var reqQty = Number(values[i][7]) || 0;
        var dispQty = (itemMap[code] !== undefined && !isNaN(itemMap[code])) ? Math.max(0, itemMap[code]) : reqQty;
        itemSheet.getRange(i + 2, 9).setValue(dispQty);
        totalDispensed += dispQty;
        dispensedItems.push({ drug_code: code, drug_name: drugName, req_qty: reqQty, dispensed_qty: dispQty });
      }
    }
  }

  var approverName = String(payload.approver || 'เภสัชกรคลังใหญ่');
  reqSheet.getRange(reqRowIdx, 5).setValue(CONFIG.STATUS.DISPENSED);
  reqSheet.getRange(reqRowIdx, 8).setValue(totalDispensed);
  reqSheet.getRange(reqRowIdx, 9).setValue(approverName);
  reqSheet.getRange(reqRowIdx, 10).setValue(nowIso_());

  var pdfUrl = '';
  try {
    var pdfRes = generatePdfReport_(reqId);
    pdfUrl = pdfRes && pdfRes.pdfUrl ? pdfRes.pdfUrl : '';
  } catch (pdfErr) {
    buildPrintReportSheet_(ss, reqId, null);
  }

  var lineNotify = { ok: false, skipped: true };
  try {
    lineNotify = notifyLineRequisitionDispensed_(reqId, approverName, dispensedItems, totalDispensed, pdfUrl);
  } catch (err) {
    lineNotify = { ok: false, error: err.message || String(err) };
  }

  return { ok: true, req_id: reqId, status: CONFIG.STATUS.DISPENSED, total_dispensed_qty: totalDispensed, pdf_url: pdfUrl, line_notify: lineNotify };
}

/**
 * รับเข้าคลังย่อย -> บวกยอดคงคลังใน Drugs_Master อัตโนมัติ + บันทึก Stock_Transactions
 */
function receiveRequisition_(payload) {
  var reqId = String(payload.req_id || payload['เลขที่ใบเบิก'] || '').trim();
  if (!reqId) throw new Error('กรุณาระบุเลขที่ใบเบิก');

  var ss = getSpreadsheet_();
  var reqSheet = ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS);
  var itemSheet = ss.getSheetByName(CONFIG.SHEETS.REQ_ITEMS);
  var drugSheet = ss.getSheetByName(CONFIG.SHEETS.DRUGS);

  var reqRowIdx = findRowByColumnValue_(reqSheet, 1, reqId);
  if (reqRowIdx < 0) throw new Error('ไม่พบใบเบิก: ' + reqId);

  var currentStatus = String(reqSheet.getRange(reqRowIdx, 5).getValue());
  if (currentStatus === CONFIG.STATUS.RECEIVED) {
    return { ok: true, alreadyReceived: true, req_id: reqId, message: 'ใบเบิกนี้รับเข้าคลังไปแล้ว' };
  }

  var overrideMap = {};
  if (Array.isArray(payload.items)) {
    payload.items.forEach(function (x) {
      overrideMap[String(x.drug_code)] = Number(x.received_qty);
    });
  }

  var lastItemRow = itemSheet.getLastRow();
  var actor = String(payload.receiver || payload.actor || 'เจ้าหน้าที่คลังย่อย');
  var updatesCount = 0;
  var receivedItems = [];

  if (lastItemRow >= 2) {
    var values = itemSheet.getRange(2, 1, lastItemRow - 1, 11).getValues();
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][1]) === reqId) {
        var code = String(values[i][3]);
        var drugName = String(values[i][4]);
        var reqQty = Number(values[i][7]) || 0;
        var dispQtyRaw = Number(values[i][8]) || 0;
        var dispQty = dispQtyRaw || reqQty;
        var recvQty = (overrideMap[code] !== undefined && !isNaN(overrideMap[code])) ? Math.max(0, overrideMap[code]) : dispQty;
        itemSheet.getRange(i + 2, 10).setValue(recvQty);
        receivedItems.push({
          drug_code: code,
          drug_name: drugName,
          req_qty: reqQty,
          dispensed_qty: dispQtyRaw,
          received_qty: recvQty
        });

        if (recvQty > 0) {
          var dRowIdx = findRowByColumnValue_(drugSheet, 1, code);
          if (dRowIdx > 0) {
            var before = Number(drugSheet.getRange(dRowIdx, 7).getValue()) || 0;
            var after = before + recvQty;
            drugSheet.getRange(dRowIdx, 7).setValue(after);
            drugSheet.getRange(dRowIdx, 11).setValue(nowIso_());
            appendTransaction_(ss, CONFIG.TX_TYPE.RECEIVE, reqId, code, drugName, recvQty, before, after, actor, 'รับยาเข้าคลังตามใบเบิก');
            updatesCount++;
          }
        }
      }
    }
  }

  reqSheet.getRange(reqRowIdx, 5).setValue(CONFIG.STATUS.RECEIVED);
  reqSheet.getRange(reqRowIdx, 11).setValue(nowIso_());
  var pdfUrl = '';
  try {
    var pdfRes = generatePdfReport_(reqId);
    pdfUrl = pdfRes && pdfRes.pdfUrl ? pdfRes.pdfUrl : '';
  } catch (pdfErr) {
    buildPrintReportSheet_(ss, reqId, null);
  }

  var lineNotify = { ok: false, skipped: true };
  try {
    lineNotify = notifyLineRequisitionReceived_(reqId, actor, updatesCount, receivedItems, pdfUrl);
  } catch (err) {
    lineNotify = { ok: false, error: err.message || String(err) };
  }

  return { ok: true, req_id: reqId, status: CONFIG.STATUS.RECEIVED, updated_drugs: updatesCount, pdf_url: pdfUrl, line_notify: lineNotify };
}

/* ==================== Helpers ==================== */

function appendTransaction_(ss, type, refId, drugCode, drugName, delta, before, after, actor, note) {
  var sheet = ss.getSheetByName(CONFIG.SHEETS.TRANSACTIONS);
  var txId = 'TX-' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
  var nextRow = sheet.getLastRow() + 1;
  sheet.getRange(nextRow, 1).setNumberFormat('@');
  sheet.getRange(nextRow, 4, 1, 2).setNumberFormat('@');
  sheet.getRange(nextRow, 1, 1, 11).setValues([[
    txId, nowIso_(), type, String(refId), String(drugCode), String(drugName), delta, before, after, String(actor), String(note || '')
  ]]);
}

function generateReqId_(reqSheet) {
  var prefix = 'REQ-' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMdd') + '-';
  var lastRow = reqSheet.getLastRow();
  var maxNum = 0;
  if (lastRow >= 2) {
    var ids = reqSheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      var val = String(ids[i][0] || '');
      if (val.indexOf(prefix) === 0) {
        var n = parseInt(val.substring(prefix.length), 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
  }
  return prefix + String(maxNum + 1).padStart(3, '0');
}

function readTableObjects_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  var data = sheet.getDataRange().getDisplayValues();
  var headers = data[0];
  var out = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i].every(function (v) { return String(v).trim() === ''; })) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = data[i][j];
    }
    out.push(obj);
  }
  return out;
}

function findRowByColumnValue_(sheet, colOneBased, value) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  var target = String(value).trim();
  var vals = sheet.getRange(2, colOneBased, lastRow - 1, 1).getDisplayValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim() === target) {
      return i + 2;
    }
  }
  return -1;
}

function parseRequestBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  return JSON.parse(e.postData.contents);
}

function assertToken_(provided) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (expected && String(provided || '') !== String(expected)) {
    throw new Error('Unauthorized: API_TOKEN ไม่ถูกต้อง');
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
