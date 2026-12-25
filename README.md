# ระบบเบิกยาฝ่ายเภสัชกรรม (Pharmacy Requisition App)

แอปพลิเคชันจัดการสต็อกและใบเบิกยา (อ้างอิงข้อมูลและรูปแบบฟอร์มจริงจาก `ใบเบิกยาาา-y0fzba.xlsx` จำนวน 28 รายการ) เชื่อมต่อครบทั้ง **Google Sheets + Google Apps Script + AppSheet + GitHub**

### ลิงก์ระบบที่สร้างแล้ว
- **Google Sheets Database:** https://docs.google.com/spreadsheets/d/1CbDK9GOfmr9hOrQrshxHLIItEoVZWmeegcCONCr5nhA/edit (ID: `1CbDK9GOfmr9hOrQrshxHLIItEoVZWmeegcCONCr5nhA`)
- **GitHub Repository:** https://github.com/Wang-Skr2932/pharmacy-requisition-app
- **Web App (GitHub Pages):** https://wang-skr2932.github.io/pharmacy-requisition-app/

---

## สถาปัตยกรรมระบบ

```text
┌────────────────────┐      ┌─────────────────────────┐
│  AppSheet Mobile   │      │  Web App (GitHub Pages) │
│  (สแกน/บันทึกหน้างาน) │      │  web/index.html         │
└─────────┬──────────┘      └────────────┬────────────┘
          │ Sync / Webhook POST          │ Fetch JSON API
          ▼                              ▼
┌─────────────────────────────────────────────────────┐
│        Google Apps Script (gas/Code.gs)             │
│  • REST API (doGet / doPost) + LockService          │
│  • ออกเลขที่ใบเบิก REQ-YYYYMMDD-XXX อัตโนมัติ        │
│  • สร้างชีต "พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ" + PDF   │
└────────────────────────┬────────────────────────────┘
                         ▼
┌─────────────────────────────────────────────────────┐
│                 Google Sheets DB                    │
│  Drugs_Master | Requisitions | Requisition_Items    │
│  Stock_Transactions | พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ │
└─────────────────────────────────────────────────────┘
                         ▲
                         │ Auto-deploy via GitHub Actions
┌────────────────────────┴────────────────────────────┐
│              GitHub Repository                      │
│  .github/workflows/deploy-gas.yml  (clasp push)     │
│  .github/workflows/deploy-pages.yml (GitHub Pages)  │
└─────────────────────────────────────────────────────┘
```

---

## สูตรธุรกิจหลักจากไฟล์ Excel เดิม

- **จำนวนที่ควรเบิกอัตโนมัติ**: `MAX(0, Min - คงคลัง)` (ตรวจตรงกับไฟล์ Excel ครบทั้ง 28 รายการ 100%)
- **สถานะสต็อก**:
  - `คงคลัง = 0` → `หมดสต็อก` (5 รายการตั้งต้น)
  - `0 < คงคลัง < Min` → `ต่ำกว่า Min` (19 รายการตั้งต้น — รวมต่ำกว่าเกณฑ์ทั้งหมด 24 รายการ)
  - `คงคลัง >= Min` → `ปกติ` (4 รายการตั้งต้น)
- **รวมจำนวนเบิกตั้งต้น**: `2,404` หน่วย

---

## โครงสร้างไฟล์

| โฟลเดอร์ / ไฟล์ | หน้าที่ |
|---|---|
| `data/` | ไฟล์ CSV (UTF-8 BOM) และ `seed-data.json` สำหรับนำเข้าหรือตรวจสอบข้อมูล 28 รายการ |
| `gas/Config.gs` | ค่าคงที่ ชื่อชีต หัวตาราง และข้อมูลยาตั้งต้น 28 รายการ |
| `gas/Setup.gs` | ฟังก์ชัน `setupDatabase()` สร้าง 5 ชีต + สูตร + Data Validation + Conditional Formatting |
| `gas/Code.gs` | REST API (`doGet`/`doPost`) + ตัวรับ Webhook จาก AppSheet |
| `gas/ReportService.gs` | สร้างชีต `พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ` และส่งออก A4 PDF ลง Google Drive |
| `gas/LineService.gs` | ส่งแจ้งเตือนรายการเบิกยา/จ่ายยา/รับเข้า/ยาต่ำกว่า Min ผ่าน **LINE Messaging API** + คำสั่ง Reply ฟรี (`#id`, `สรุปยา`, `ใบเบิกล่าสุด`) |
| `docs/LINE_SETUP_TH.md` | คู่มือตั้งค่าแจ้งเตือน LINE Messaging API (แทน LINE Notify ที่ยุติให้บริการแล้ว) |
| `appsheet/APPSHEET_SETUP_TH.md` | คู่มือตั้งค่า AppSheet ทีละตาราง, Slice, Automation Bot และ UX |
| `appsheet/webhook_templates.json` | ตัวอย่าง JSON Body สำหรับเชื่อม AppSheet Bot → GAS |
| `web/` | เว็บแอปฯ เบิกยา (HTML + Vanilla CSS/JS) พร้อมพิมพ์ฟอร์ม A4 และทดสอบแบบ Offline Demo ได้ทันที |
| `.github/workflows/` | GitHub Actions สำหรับ auto-deploy GAS (`deploy-gas.yml`) และ GitHub Pages (`deploy-pages.yml`) |

---

## ขั้นตอนติดตั้ง (4 ขั้นตอน)

### ขั้นที่ 1: สร้าง Google Sheet และติดตั้ง Google Apps Script
1. สร้าง Google Sheet ใหม่ (เช่น ตั้งชื่อ `ระบบเบิกยาฝ่ายเภสัชกรรม`)
2. ไปที่ **Extensions > Apps Script**
3. นำไฟล์ทั้งหมดในโฟลเดอร์ `gas/` ไปวาง (หรือใช้ `clasp push`)
4. เลือกฟังก์ชัน **`setupDatabase`** แล้วกด **Run** (อนุญาตสิทธิ์ครั้งแรก)
   - ระบบจะสร้างครบทั้ง 5 ชีตพร้อมข้อมูลยา 28 รายการ และเมนู `🏥 ระบบเบิกยา`
5. กด **Deploy > New deployment > Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - คัดลอก **Web App URL** (`https://script.google.com/macros/s/.../exec`)
6. *(แนะนำ)* เพิ่มความปลอดภัยโดยไปที่ **Project Settings > Script Properties** แล้วเพิ่ม `API_TOKEN`

### ขั้นที่ 2: เชื่อมต่อ AppSheet
เปิดอ่านคู่มือแบบละเอียดทีละขั้นตอนใน [`appsheet/APPSHEET_SETUP_TH.md`](./appsheet/APPSHEET_SETUP_TH.md)

### ขั้นที่ 3: เชื่อมต่อ GitHub & Auto-Deploy
1. สร้าง Repository ใหม่บน GitHub แล้ว push โค้ดนี้ขึ้น branch `main`
2. ตั้งค่า **Repository Secrets** (`Settings > Secrets and variables > Actions`):
   - `CLASPRC_JSON` — เนื้อหาไฟล์ `~/.clasprc.json` หลังรัน `npm run clasp:login`
   - `GAS_SCRIPT_ID` — Script ID จาก Apps Script Project Settings
   - `GAS_DEPLOYMENT_ID` — *(ไม่บังคับ)* Deployment ID เพื่ออัปเดตเวอร์ชัน Web App อัตโนมัติ
3. เปิด **Settings > Pages > Source: GitHub Actions** เพื่อให้ GitHub เผยแพร่หน้า `web/` เป็นเว็บแอปฯ ออนไลน์ฟรี

### ขั้นที่ 4: เปิดใช้งานเว็บแอปฯ
1. เปิด URL GitHub Pages (หรือเปิด `web/index.html` โดยตรง)
2. กดปุ่ม **เชื่อมต่อ GAS / ตั้งค่า** มุมขวาบน
3. วาง **Web App URL** (และ `API_TOKEN` ถ้าตั้งไว้) → กด **ทดสอบการเชื่อมต่อและซิงค์ข้อมูล**
   - หากยังไม่เชื่อมต่อ เว็บแอปฯ จะทำงานใน **โหมดทดลอง (Demo LocalStorage)** ให้ลองเบิกยา จ่ายยา รับเข้าคลัง และพิมพ์ใบเบิกได้ทันที!

---

## หมายเหตุสำคัญเรื่องข้อมูลตั้งต้น
- รหัสยาเช่น `0703163`, `0601012`, `0201032` มีเลข `0` นำหน้า ระบบตั้งรูปแบบคอลัมน์เป็น `Text (@)` ทุกจุดเพื่อไม่ให้เลข 0 หาย
- ในไฟล์ Excel ต้นฉบับคอลัมน์ `จำนวนจ่าย` มีเลขเรียงตัวอย่าง `98..125` ระบบจึงตั้งค่าเริ่มต้น `จำนวนจ่าย` ของใบเบิกใหม่เป็น `0` เพื่อรอคลังใหญ่กรอกยอดจ่ายจริง
