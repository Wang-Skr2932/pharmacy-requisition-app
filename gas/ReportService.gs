/**
 * ReportService.gs
 * สร้างแผ่นงาน "พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ" ให้ตรงกับฟอร์ม ใบเบิกยาาา-y0fzba.xlsx
 * และส่งออกเป็นไฟล์ PDF ลง Google Drive พร้อมบันทึกลิงก์กลับเข้าชีต Requisitions
 */

function buildPrintReportSheet_(ss, reqId, overrideItems) {
  var sheetName = CONFIG.SHEETS.PRINT_REPORT;
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  sheet.clear();
  sheet.clearFormats();

  // ดึงข้อมูลหัวใบเบิก (หากระบุ reqId)
  var reqDate = todayDate_();
  var dept = CONFIG.DEFAULT_UNIT_NAME;
  var requester = '';
  var approver = '';

  if (reqId) {
    var reqSheet = ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS);
    var reqRows = readTableObjects_(reqSheet);
    for (var r = 0; r < reqRows.length; r++) {
      if (String(reqRows[r]['เลขที่ใบเบิก']) === String(reqId)) {
        reqDate = String(reqRows[r]['วันที่เบิก'] || todayDate_());
        dept = String(reqRows[r]['หน่วยงาน/คลังย่อย'] || dept);
        requester = String(reqRows[r]['ผู้เบิก'] || '');
        approver = String(reqRows[r]['ผู้อนุมัติ/จ่าย'] || '');
        break;
      }
    }
  }

  // ดึงรายการยาที่จะแสดง
  var rowsData = [];
  if (overrideItems && overrideItems.length > 0) {
    rowsData = overrideItems.map(function (it, idx) {
      return [
        it.seq || idx + 1,
        reqDate,
        String(it.drug_code),
        it.drug_name,
        '',
        Number(it.min_stock) || 0,
        Number(it.current_stock) || 0,
        Number(it.req_qty) || 0,
        Number(it.dispensed_qty) || 0,
        Number(it.received_qty) || 0
      ];
    });
  } else if (reqId) {
    var itemSheet = ss.getSheetByName(CONFIG.SHEETS.REQ_ITEMS);
    var allItems = readTableObjects_(itemSheet).filter(function (x) {
      return String(x['เลขที่ใบเบิก']) === String(reqId);
    });
    rowsData = allItems.map(function (it, idx) {
      return [
        it['ลำดับที่'] || idx + 1,
        reqDate,
        String(it['รหัสยา']),
        it['รายการเวชภัณฑ์'],
        '',
        Number(it['Min']) || 0,
        Number(it['คงคลังก่อนเบิก']) || 0,
        Number(it['จำนวนเบิก']) || 0,
        Number(it['จำนวนจ่าย']) || 0,
        Number(it['จำนวนรับเข้า']) || 0
      ];
    });
  } else {
    var drugSheet = ss.getSheetByName(CONFIG.SHEETS.DRUGS);
    var drugs = readTableObjects_(drugSheet);
    rowsData = drugs.map(function (d, idx) {
      var minS = Number(d['Min']) || 0;
      var curS = Number(d['คงคลัง']) || 0;
      return [
        d['ลำดับที่'] || idx + 1,
        reqDate,
        String(d['รหัสยา']),
        d['รายการเวชภัณฑ์'],
        '',
        minS,
        curS,
        Math.max(0, minS - curS),
        '',
        ''
      ];
    });
  }

  // Row 1: Title merged C1:J1 (ตรงกับไฟล์ต้นฉบับ)
  sheet.getRange('A1:B1').merge().setValue(reqId ? ('เลขที่: ' + reqId) : 'รายงานคลัง')
    .setFontSize(10).setFontWeight('bold').setVerticalAlignment('middle').setHorizontalAlignment('left');
  sheet.getRange('C1:J1').merge().setValue(CONFIG.REPORT_TITLE)
    .setFontSize(16).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);

  // Row 2: Headers matching original Excel A2:J2
  var headers = ['ลำดับที่', 'วันที่', 'รหัสยา', 'รายการเวชภัณฑ์', 'รับเข้า', 'Min', 'คงคลัง', 'จำนวนเบิก', 'จำนวนจ่าย', 'จำนวนรับเข้า'];
  sheet.getRange(2, 1, 1, headers.length).setValues([headers])
    .setBackground('#0f766e')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setRowHeight(2, 30);

  // Rows 3+: Data
  if (rowsData.length > 0) {
    sheet.getRange(3, 3, rowsData.length, 1).setNumberFormat('@'); // รหัสยาเป็น Text
    sheet.getRange(3, 2, rowsData.length, 1).setNumberFormat('yyyy-mm-dd');
    sheet.getRange(3, 1, rowsData.length, headers.length).setValues(rowsData);
    sheet.getRange(3, 6, rowsData.length, 5).setNumberFormat('#,##0');
    sheet.getRange(3, 1, rowsData.length, 1).setHorizontalAlignment('center');
    sheet.getRange(3, 2, rowsData.length, 2).setHorizontalAlignment('center');
    sheet.getRange(3, 5, rowsData.length, 6).setHorizontalAlignment('right');
    sheet.setRowHeights(3, rowsData.length, 22);

    // Summary row
    var sumRow = 3 + rowsData.length;
    sheet.getRange(sumRow, 1, 1, 5).merge().setValue('รวมทั้งหมด (' + rowsData.length + ' รายการ) — ' + dept)
      .setFontWeight('bold').setHorizontalAlignment('right').setBackground('#f1f5f9');
    sheet.getRange(sumRow, 6).setFormula('=SUM(F3:F' + (sumRow - 1) + ')');
    sheet.getRange(sumRow, 7).setFormula('=SUM(G3:G' + (sumRow - 1) + ')');
    sheet.getRange(sumRow, 8).setFormula('=SUM(H3:H' + (sumRow - 1) + ')');
    sheet.getRange(sumRow, 9).setFormula('=SUM(I3:I' + (sumRow - 1) + ')');
    sheet.getRange(sumRow, 10).setFormula('=SUM(J3:J' + (sumRow - 1) + ')');
    sheet.getRange(sumRow, 6, 1, 5).setFontWeight('bold').setNumberFormat('#,##0').setBackground('#f1f5f9');

    // Borders
    sheet.getRange(2, 1, rowsData.length + 2, headers.length)
      .setBorder(true, true, true, true, true, true, '#cbd5e1', SpreadsheetApp.BorderStyle.SOLID);

    // Signature block
    var sigRow = sumRow + 2;
    sheet.getRange(sigRow, 1, 1, 3).merge().setValue('ผู้เบิก: ' + (requester || '....................................'));
    sheet.getRange(sigRow, 4, 1, 4).merge().setValue('ผู้จ่ายยา: ' + (approver || '....................................'));
    sheet.getRange(sigRow, 8, 1, 3).merge().setValue('ผู้รับเข้า: ....................................');
    sheet.getRange(sigRow, 1, 1, 10).setFontSize(10).setHorizontalAlignment('center');
  }

  // Column widths closely matching original Excel
  setColWidths_(sheet, [62, 92, 90, 340, 66, 66, 72, 86, 86, 98]);
  sheet.setFrozenRows(2);
  return sheet;
}

/**
 * ส่งออกชีต "พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ" เป็น PDF และบันทึกลง Google Drive
 */
function generatePdfReport_(reqId) {
  var ss = getSpreadsheet_();
  var sheet = buildPrintReportSheet_(ss, reqId, null);
  SpreadsheetApp.flush();

  var exportUrl = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export'
    + '?format=pdf'
    + '&gid=' + sheet.getSheetId()
    + '&size=A4'
    + '&portrait=true'
    + '&fitw=true'
    + '&gridlines=false'
    + '&printtitle=false'
    + '&sheetnames=false'
    + '&pagenum=CENTER'
    + '&fzr=true'
    + '&top_margin=0.4&bottom_margin=0.4&left_margin=0.35&right_margin=0.35';

  var token = ScriptApp.getOAuthToken();
  var blob = UrlFetchApp.fetch(exportUrl, {
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: false
  }).getBlob();

  var filename = 'ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม_' + (reqId || ('STOCK_' + todayDate_())) + '.pdf';
  blob.setName(filename);

  var folder = getOrCreateDriveFolder_(CONFIG.PDF_FOLDER_NAME);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  var pdfUrl = file.getUrl();

  // บันทึกลิงก์ PDF กลับไปที่ Requisitions หากระบุ reqId
  if (reqId) {
    var reqSheet = ss.getSheetByName(CONFIG.SHEETS.REQUISITIONS);
    var rowIdx = findRowByColumnValue_(reqSheet, 1, reqId);
    if (rowIdx > 0) {
      reqSheet.getRange(rowIdx, 13).setValue(pdfUrl);
    }
  }

  return {
    ok: true,
    reqId: reqId || null,
    fileName: filename,
    pdfUrl: pdfUrl,
    fileId: file.getId()
  };
}

function getOrCreateDriveFolder_(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(folderName);
}
