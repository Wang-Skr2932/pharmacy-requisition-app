/**
 * WebApp.gs
 * Helper เสริมสำหรับกรณีต้องการเปิดเว็บแอปผ่าน URL ของ Google Apps Script โดยตรง
 * (แนะนำหลัก: โฮสต์โฟลเดอร์ web/ บน GitHub Pages แล้วชี้ API URL มาที่ GAS เพื่อความเร็วและจัดการโค้ดผ่าน Git)
 */

/**
 * แสดงคำแนะนำเมื่อเปิดลิงก์ GAS Web App บนเบราว์เซอร์โดยไม่ใส่พารามิเตอร์ action
 */
function buildApiStatusPage_() {
  var ss = getSpreadsheet_();
  var html = [
    '<!DOCTYPE html><html lang="th"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>Pharmacy Requisition API</title>',
    '<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:40px auto;padding:0 20px;line-height:1.6;color:#1e293b;background:#f8fafc}',
    '.card{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;box-shadow:0 1px 3px rgba(0,0,0,.05)}',
    'h1{margin:0 0 8px;font-size:20px;color:#0f766e}code{background:#f1f5f9;padding:2px 6px;border-radius:6px;font-size:13px}',
    '.ok{display:inline-block;background:#dcfce7;color:#166534;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600}</style>',
    '</head><body><div class="card">',
    '<span class="ok">API พร้อมใช้งาน</span>',
    '<h1 style="margin-top:12px">ระบบเบิกยาฝ่ายเภสัชกรรม (GAS Backend)</h1>',
    '<p>เชื่อมต่อกับ Google Sheet: <strong>' + escapeHtml_(ss.getName()) + '</strong></p>',
    '<p>ทดสอบดึงข้อมูล JSON: <code>?action=getBootstrap</code></p>',
    '<p>ตรวจสอบสถานะระบบ: <code>?action=ping</code></p>',
    '<p>สำหรับ AppSheet Automation Bot ให้ส่ง <code>POST</code> JSON มาที่ URL เดียวกันนี้</p>',
    '</div></body></html>'
  ].join('');

  return HtmlService.createHtmlOutput(html)
    .setTitle('Pharmacy Requisition API')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function escapeHtml_(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
