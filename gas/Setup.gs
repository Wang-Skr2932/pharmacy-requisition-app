/**
 * Setup.gs
 * ติดตั้งโครงสร้างฐานข้อมูล Google Sheets อัตโนมัติในคลิกเดียว
 * วิธีใช้: เลือกฟังก์ชัน setupDatabase แล้วกด Run ใน Apps Script Editor
 */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏥 ระบบเบิกยา')
    .addItem('1. ติดตั้งโครงสร้างชีต + ยา 28 รายการ', 'setupDatabase')
    .addItem('2. อัปเดตรายงานพิมพ์จากสต็อกปัจจุบัน', 'refreshPrintReportFromMenu')
    .addItem('3. สร้างไฟล์ PDF ใบเบิกยา', 'exportCurrentReportPdfFromMenu')
    .addSeparator()
    .addItem('4. ทดสอบส่งแจ้งเตือน LINE', 'testLineFromMenu')
    .addItem('5. ส่งสรุปยาต่ำกว่า Min เข้า LINE', 'sendLowStockLineFromMenu')
    .addItem('6. ส่งใบเบิกยาล่าสุดเข้า LINE', 'sendLatestRequisitionLineFromMenu')
    .addItem('7. ส่งใบเบิกตามเลขที่เข้า LINE', 'promptSendRequisitionLineFromMenu')
    .addToUi();
}

/**
 * สร้างทั้ง 5 แผ่นงานพร้อม Format, Validation, Formula และ Seed ข้อมูลยา 28 รายการ
 * ปลอดภัยเมื่อรันซ้ำ (จะไม่ลบข้อมูลใบเบิกที่มีอยู่แล้ว)
 */
function setupDatabase() {
  var ss = getSpreadsheet_();

  // 1. Drugs_Master
  var drugsSheet = ensureSheet_(ss, CONFIG.SHEETS.DRUGS, CONFIG.HEADERS.DRUGS, '#0f766e');
  drugsSheet.getRange('A:A').setNumberFormat('@'); // ป้องกันเลข 0 นำหน้ารหัสยาหาย
  drugsSheet.getRange('F:H').setNumberFormat('#,##0');

  if (drugsSheet.getLastRow() <= 1) {
    var now = nowIso_();
    var rows = SEED_DRUGS.map(function (d, idx) {
      var r = idx + 2;
      return [
        d.drug_code,
        d.seq,
        d.drug_name,
        d.category,
        d.unit,
        d.min_stock,
        d.current_stock,
        '=MAX(0, F' + r + '-G' + r + ')',
        '=IF(G' + r + '<=0,"หมดสต็อก",IF(G' + r + '<F' + r + ',"ต่ำกว่า Min","ปกติ"))',
        true,
        now
      ];
    });
    drugsSheet.getRange(2, 1, rows.length, CONFIG.HEADERS.DRUGS.length).setValues(rows);
    applyStockConditionalFormatting_(drugsSheet);
    setColWidths_(drugsSheet, [105, 72, 340, 145, 95, 75, 85, 110, 110, 72, 155]);
  }

  // 2. Requisitions
  var reqSheet = ensureSheet_(ss, CONFIG.SHEETS.REQUISITIONS, CONFIG.HEADERS.REQUISITIONS, '#155e75');
  reqSheet.getRange('A:A').setNumberFormat('@');
  reqSheet.getRange('B:B').setNumberFormat('yyyy-mm-dd');
  reqSheet.getRange('F:H').setNumberFormat('#,##0');
  setStatusValidation_(reqSheet, 'E2:E2000', [
    CONFIG.STATUS.DRAFT,
    CONFIG.STATUS.PENDING,
    CONFIG.STATUS.DISPENSED,
    CONFIG.STATUS.RECEIVED,
    CONFIG.STATUS.CANCELLED
  ]);
  setColWidths_(reqSheet, [155, 105, 165, 130, 120, 95, 105, 105, 135, 135, 135, 220, 220]);

  // 3. Requisition_Items
  var itemSheet = ensureSheet_(ss, CONFIG.SHEETS.REQ_ITEMS, CONFIG.HEADERS.REQ_ITEMS, '#1e40af');
  itemSheet.getRange('A:B').setNumberFormat('@');
  itemSheet.getRange('D:D').setNumberFormat('@');
  itemSheet.getRange('F:J').setNumberFormat('#,##0');
  setColWidths_(itemSheet, [160, 155, 70, 105, 320, 75, 110, 95, 95, 105, 180]);

  // 4. Stock_Transactions
  var txSheet = ensureSheet_(ss, CONFIG.SHEETS.TRANSACTIONS, CONFIG.HEADERS.TRANSACTIONS, '#334155');
  txSheet.getRange('A:A').setNumberFormat('@');
  txSheet.getRange('D:E').setNumberFormat('@');
  txSheet.getRange('G:I').setNumberFormat('#,##0');
  setColWidths_(txSheet, [165, 155, 95, 155, 105, 300, 115, 95, 95, 130, 220]);

  // 5. พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ (รูปแบบตรงกับไฟล์ Excel ต้นฉบับ)
  buildPrintReportSheet_(ss, null, null);

  return {
    ok: true,
    spreadsheetId: ss.getId(),
    spreadsheetName: ss.getName(),
    message: 'ติดตั้งฐานข้อมูลครบทั้ง 5 ชีตและข้อมูลยา 28 รายการเรียบร้อยแล้ว'
  };
}

function ensureSheet_(ss, name, headers, headerColor) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    var existing = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    if (!existing[0]) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange
    .setBackground(headerColor)
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setRowHeight(1, 34);
  sheet.setFrozenRows(1);
  return sheet;
}

function setColWidths_(sheet, widths) {
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }
}

function setStatusValidation_(sheet, a1Range, values) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(a1Range).setDataValidation(rule);
}

function applyStockConditionalFormatting_(sheet) {
  var range = sheet.getRange('I2:I1000');
  var rules = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('หมดสต็อก')
      .setBackground('#fee2e2')
      .setFontColor('#991b1b')
      .setBold(true)
      .setRanges([range])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('ต่ำกว่า Min')
      .setBackground('#fef3c7')
      .setFontColor('#92400e')
      .setBold(true)
      .setRanges([range])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('ปกติ')
      .setBackground('#dcfce7')
      .setFontColor('#166534')
      .setRanges([range])
      .build()
  ];
  sheet.setConditionalFormatRules(rules);
}

function refreshPrintReportFromMenu() {
  var ss = getSpreadsheet_();
  buildPrintReportSheet_(ss, null, null);
  SpreadsheetApp.getUi().alert('อัปเดตชีต "' + CONFIG.SHEETS.PRINT_REPORT + '" เรียบร้อยแล้ว');
}

function exportCurrentReportPdfFromMenu() {
  var res = generatePdfReport_(null);
  SpreadsheetApp.getUi().alert('สร้าง PDF สำเร็จ!\nลิงก์ไฟล์: ' + res.pdfUrl);
}

function testLineFromMenu() {
  var res = testLineNotify();
  SpreadsheetApp.getUi().alert(res.ok ? 'ส่งข้อความทดสอบเข้า LINE สำเร็จ!' : ('ยังส่งไม่สำเร็จ: ' + (res.reason || (res.errors || []).join('\n'))));
}

function sendLowStockLineFromMenu() {
  var res = sendLowStockLineSummary();
  SpreadsheetApp.getUi().alert(res.ok ? 'ส่งสรุปยาต่ำกว่า Min เข้า LINE สำเร็จ!' : ('ยังส่งไม่สำเร็จ: ' + (res.reason || (res.errors || []).join('\n'))));
}

function sendLatestRequisitionLineFromMenu() {
  var res = sendLatestRequisitionLine();
  SpreadsheetApp.getUi().alert(res.ok ? 'ส่งใบเบิกยาล่าสุดเข้า LINE สำเร็จ!' : ('ยังส่งไม่สำเร็จ: ' + (res.reason || (res.errors || []).join('\n'))));
}

function promptSendRequisitionLineFromMenu() {
  var ui = SpreadsheetApp.getUi();
  var prompt = ui.prompt('ส่งใบเบิกยาเข้า LINE', 'กรุณาระบุเลขที่ใบเบิก (เช่น REQ-20261225-001):', ui.ButtonSet.OK_CANCEL);
  if (prompt.getSelectedButton() !== ui.Button.OK) return;
  var reqId = String(prompt.getResponseText() || '').trim();
  if (!reqId) return;
  try {
    var res = notifyLineRequisitionById_(reqId);
    ui.alert(res.ok ? ('ส่งใบเบิก ' + reqId + ' เข้า LINE สำเร็จ!') : ('ยังส่งไม่สำเร็จ: ' + (res.reason || (res.errors || []).join('\n'))));
  } catch (err) {
    ui.alert('เกิดข้อผิดพลาด: ' + (err.message || String(err)));
  }
}
