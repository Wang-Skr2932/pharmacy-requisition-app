/**
 * Config.gs
 * ค่าคงที่ ชื่อแผ่นงาน หัวตาราง สถานะใบเบิก และข้อมูลตั้งต้น (Seed) 28 รายการจากไฟล์ Excel
 * แหล่งข้อมูล: ใบเบิกยาาา-y0fzba.xlsx
 */

var CONFIG = {
  APP_NAME: 'ระบบเบิกยาฝ่ายเภสัชกรรม',
  REPORT_TITLE: 'ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม',
  TIMEZONE: 'Asia/Bangkok',
  PDF_FOLDER_NAME: 'Pharmacy_Requisition_PDFs',
  DEFAULT_UNIT_NAME: 'คลังยาย่อย / ห้องจ่ายยา',
  DEFAULT_SPREADSHEET_ID: '1CbDK9GOfmr9hOrQrshxHLIItEoVZWmeegcCONCr5nhA',

  SHEETS: {
    DRUGS: 'Drugs_Master',
    REQUISITIONS: 'Requisitions',
    REQ_ITEMS: 'Requisition_Items',
    TRANSACTIONS: 'Stock_Transactions',
    PRINT_REPORT: 'พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ'
  },

  STATUS: {
    DRAFT: 'ฉบับร่าง',
    PENDING: 'รอจ่าย',
    DISPENSED: 'จ่ายแล้ว',
    RECEIVED: 'รับเข้าคลังแล้ว',
    CANCELLED: 'ยกเลิก'
  },

  TX_TYPE: {
    RECEIVE: 'รับเข้า',
    DISPENSE: 'จ่ายออก',
    ADJUST: 'ปรับยอด'
  },

  HEADERS: {
    DRUGS: [
      'รหัสยา', 'ลำดับที่', 'รายการเวชภัณฑ์', 'หมวดหมู่', 'หน่วยนับ',
      'Min', 'คงคลัง', 'จำนวนที่ควรเบิก', 'สถานะสต็อก', 'ใช้งาน', 'อัปเดตล่าสุด'
    ],
    REQUISITIONS: [
      'เลขที่ใบเบิก', 'วันที่เบิก', 'หน่วยงาน/คลังย่อย', 'ผู้เบิก', 'สถานะ',
      'จำนวนรายการ', 'รวมจำนวนเบิก', 'รวมจำนวนจ่าย', 'ผู้อนุมัติ/จ่าย',
      'วันที่จ่าย', 'วันที่รับเข้า', 'หมายเหตุ', 'ลิงก์ PDF'
    ],
    REQ_ITEMS: [
      'รหัสรายการ', 'เลขที่ใบเบิก', 'ลำดับที่', 'รหัสยา', 'รายการเวชภัณฑ์',
      'Min', 'คงคลังก่อนเบิก', 'จำนวนเบิก', 'จำนวนจ่าย', 'จำนวนรับเข้า', 'หมายเหตุรายการ'
    ],
    TRANSACTIONS: [
      'Transaction_ID', 'วันที่เวลา', 'ประเภท', 'เลขที่อ้างอิง', 'รหัสยา',
      'รายการเวชภัณฑ์', 'จำนวนเปลี่ยนแปลง', 'คงคลังก่อน', 'คงคลังหลัง',
      'ผู้ดำเนินการ', 'หมายเหตุ'
    ]
  }
};

/**
 * ข้อมูลยาตั้งต้น 28 รายการ (ตรงกับไฟล์ ใบเบิกยาาา-y0fzba.xlsx)
 * ใช้รูปแบบรหัสยาเป็น String เพื่อรักษาเลข 0 นำหน้า เช่น "0703163"
 */
var SEED_DRUGS = [
  { seq: 1, drug_code: '0703163', drug_name: '*Albendazole suspension 100mg/5ml 20ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 50, current_stock: 0 },
  { seq: 2, drug_code: '1808021', drug_name: '*Aluminium & Magnesium susp  240 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 180, current_stock: 100 },
  { seq: 3, drug_code: '0701141', drug_name: '*Amoxy+Clavulanate 457 mg suspensions syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 144, current_stock: 48 },
  { seq: 4, drug_code: '0703021', drug_name: '*Amoxycillin dry 250mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100 },
  { seq: 5, drug_code: '0703023', drug_name: '*Amoxycillin dry syrup 125mg/5ml 60ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100 },
  { seq: 6, drug_code: '701064', drug_name: '*Azithromycin syrup.200 mg/5ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 48, current_stock: 24 },
  { seq: 7, drug_code: '2707001', drug_name: '*Baby-lyte 100 sachets syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ซอง/กล่อง', min_stock: 72, current_stock: 70 },
  { seq: 8, drug_code: '2703081', drug_name: '*Calcium polystyreneSulfonate100sach(kalimte)syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ซอง/กล่อง', min_stock: 5, current_stock: 3 },
  { seq: 9, drug_code: '2611032', drug_name: '*Carbocysteine 250 mg/5ml 60 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100 },
  { seq: 10, drug_code: '2611033', drug_name: '*Carminative mixture 180 ml. syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 80, current_stock: 0 },
  { seq: 11, drug_code: '701065', drug_name: '*Cetirizine diHCL syr 5mg/5ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 100, current_stock: 0 },
  { seq: 12, drug_code: '0601012', drug_name: '*Chlorpheniramine maleate 2mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 250, current_stock: 50 },
  { seq: 13, drug_code: '0704002', drug_name: '*Dicloxacillin dry 62.5mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 150 },
  { seq: 14, drug_code: '1808053', drug_name: '*Domperidone suspension 1 mg/ml 30 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 0 },
  { seq: 15, drug_code: '0703112', drug_name: '*Erythromycin 125mg/5ml dry syrup 60 ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 200 },
  { seq: 16, drug_code: '1103002', drug_name: '*Ferrous fumarate drop 15 ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด (Drop)', min_stock: 48, current_stock: 48 },
  { seq: 17, drug_code: '2611091', drug_name: '*Glyceryl Gluconate 100 mg/5ml syrub', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 100 },
  { seq: 18, drug_code: '1802084', drug_name: '*Hyoscine-n-butyl Br 5 mg./5ml 30 ml. syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 150, current_stock: 100 },
  { seq: 19, drug_code: '0201032', drug_name: '*Ibuprofen suspension 100mg/5ml 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 150 },
  { seq: 20, drug_code: '1808124', drug_name: '*Lactulose 100ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 150, current_stock: 48 },
  { seq: 21, drug_code: '1808121', drug_name: '*Magnesium hydroxide(MOM) 60 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 100, current_stock: 50 },
  { seq: 22, drug_code: '2903054', drug_name: '*Multivitamin dry syr 60ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 100, current_stock: 50 },
  { seq: 23, drug_code: '1807161', drug_name: '*O R S 6.975 g 50sach. Syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ซอง/กล่อง', min_stock: 96, current_stock: 96 },
  { seq: 24, drug_code: '0203014', drug_name: '*Paracetamol syr 120mg/5ml 60ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 500, current_stock: 50 },
  { seq: 25, drug_code: '2702083', drug_name: '*Potassium cloride  6.67meq/5ml syrup 240ml', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 55, current_stock: 55 },
  { seq: 26, drug_code: '2601084', drug_name: '*Salbutamol syrup 60 ml.', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 200, current_stock: 0 },
  { seq: 27, drug_code: '180861', drug_name: '*Simethicone suspension 15 ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 72, current_stock: 48 },
  { seq: 28, drug_code: '2611052', drug_name: '*ยาแก้ไอผสมมะขามป้อม 60ml syrup', category: 'ยาน้ำ/เวชภัณฑ์เด็ก', unit: 'ขวด', min_stock: 288, current_stock: 144 }
];

/**
 * ดึง Spreadsheet หลักที่ใช้งาน (รองรับทั้งแบบ Bound Script และ Standalone Script ผ่าน Script Property SPREADSHEET_ID)
 */
function getSpreadsheet_() {
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;

  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || CONFIG.DEFAULT_SPREADSHEET_ID;
  if (id) return SpreadsheetApp.openById(id);

  throw new Error('ไม่พบ Spreadsheet กรุณาผูกสคริปต์กับ Google Sheet หรือตั้งค่า Script Property: SPREADSHEET_ID');
}

function nowIso_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function todayDate_() {
  return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
}

function computeStockStatus_(minStock, currentStock) {
  var cur = Number(currentStock) || 0;
  var min = Number(minStock) || 0;
  if (cur <= 0) return 'หมดสต็อก';
  if (cur < min) return 'ต่ำกว่า Min';
  return 'ปกติ';
}
