# คู่มือเชื่อมต่อ AppSheet กับ Google Sheets & Google Apps Script

คู่มือนี้ออกแบบให้ตรงกับโครงสร้างตารางที่สร้างโดย [`gas/Setup.gs`](../gas/Setup.gs) และข้อมูลจากไฟล์ `ใบเบิกยาาา-y0fzba.xlsx`

---

## 1. เชื่อมต่อแหล่งข้อมูล (Data > Tables)

1. เปิด [AppSheet](https://www.appsheet.com) → **Create > App > Start with existing data**
2. เลือก Google Sheet ที่รัน `setupDatabase()` เรียบร้อยแล้ว
3. เพิ่มตารางทั้ง 4 ตารางหลัก:
   - `Drugs_Master` (อ่าน/แก้ไข)
   - `Requisitions` (เพิ่ม/แก้ไข/ลบ)
   - `Requisition_Items` (เพิ่ม/แก้ไข/ลบ)
   - `Stock_Transactions` (อ่านอย่างเดียว / บันทึกผ่านระบบ)

> ไม่จำเป็นต้องเพิ่มแผ่นงาน `พิมพ์รายงานสรุปรับ-จ่าย-คงเหลือ` เข้า AppSheet เพราะแผ่นงานนั้นใช้สำหรับให้ Google Apps Script ส่งออกเป็น PDF

---

## 2. ตั้งค่าคอลัมน์ทีละตาราง (Data > Columns)

### ตาราง `Drugs_Master`

| คอลัมน์ | Type | Key / Label | Formula / Config |
|---|---|---|---|
| `รหัสยา` | `Text` | **Key** | ป้องกันเลข 0 นำหน้าหาย เช่น `0703163` |
| `ลำดับที่` | `Number` | — | เรียงลำดับรายการ |
| `รายการเวชภัณฑ์` | `Text` | **Label** | ชื่อยา |
| `หมวดหมู่` | `Enum` | — | ค่า: `ยาน้ำ/เวชภัณฑ์เด็ก`, `ยาเม็ด`, `ยาฉีด`, `เวชภัณฑ์` |
| `หน่วยนับ` | `Enum` | — | ค่า: `ขวด`, `ขวด (Drop)`, `ซอง/กล่อง`, `เม็ด`, `หลอด` |
| `Min` | `Number` | — | เกณฑ์สต็อกขั้นต่ำ |
| `คงคลัง` | `Number` | — | ยอดคงเหลือปัจจุบัน |
| `จำนวนที่ควรเบิก` | `Number` | — | (Virtual/Sheet Formula) `MAX(0, [Min] - [คงคลัง])` |
| `สถานะสต็อก` | `Text` | — | `IF([คงคลัง] <= 0, "หมดสต็อก", IF([คงคลัง] < [Min], "ต่ำกว่า Min", "ปกติ"))` |
| `ใช้งาน` | `Yes/No` | — | Initial Value: `TRUE` |
| `อัปเดตล่าสุด` | `DateTime` | — | ChangeTimestamp เมื่อแก้ไข `คงคลัง` |

### ตาราง `Requisitions`

| คอลัมน์ | Type | Key / Label | Formula / Config |
|---|---|---|---|
| `เลขที่ใบเบิก` | `Text` | **Key / Label** | Initial Value: `"REQ-" & TEXT(TODAY(), "YYYYMMDD") & "-" & UNIQUEID()` (หรือเว้นให้ GAS ออกเลขให้) |
| `วันที่เบิก` | `Date` | — | Initial Value: `TODAY()` |
| `หน่วยงาน/คลังย่อย` | `Enum` | — | ค่า: `คลังยาย่อย / ห้องจ่ายยา`, `ห้องฉุกเฉิน (ER)`, `ผู้ป่วยใน (IPD)`, `ผู้ป่วยนอก (OPD)` |
| `ผู้เบิก` | `Text` | — | Initial Value: `USEREMAIL()` |
| `สถานะ` | `Enum` | — | ค่า: `ฉบับร่าง`, `รอจ่าย`, `จ่ายแล้ว`, `รับเข้าคลังแล้ว`, `ยกเลิก` (Initial: `รอจ่าย`) |
| `จำนวนรายการ` | `Number` | — | App Formula (หรือ Virtual): `COUNT([Related Requisition_Itemss])` |
| `รวมจำนวนเบิก` | `Number` | — | App Formula: `SUM([Related Requisition_Itemss][จำนวนเบิก])` |
| `รวมจำนวนจ่าย` | `Number` | — | App Formula: `SUM([Related Requisition_Itemss][จำนวนจ่าย])` |
| `ผู้อนุมัติ/จ่าย` | `Text` | — | ชื่อเภสัชกร |
| `วันที่จ่าย` | `DateTime` | — | — |
| `วันที่รับเข้า` | `DateTime` | — | — |
| `หมายเหตุ` | `LongText` | — | — |
| `ลิงก์ PDF` | `Url` | — | อัปเดตอัตโนมัติโดย GAS หลังสร้าง PDF |

### ตาราง `Requisition_Items`

| คอลัมน์ | Type | Key / Label | Formula / Config |
|---|---|---|---|
| `รหัสรายการ` | `Text` | **Key** | Initial Value: `UNIQUEID()` |
| `เลขที่ใบเบิก` | `Ref` | — | Source Table: `Requisitions` (**เปิด Is a part of?** ✅) |
| `ลำดับที่` | `Number` | — | Initial Value: `[รหัสยา].[ลำดับที่]` |
| `รหัสยา` | `Ref` | **Label** | Source Table: `Drugs_Master` |
| `รายการเวชภัณฑ์` | `Text` | — | Initial Value: `[รหัสยา].[รายการเวชภัณฑ์]` |
| `Min` | `Number` | — | Initial Value: `[รหัสยา].[Min]` |
| `คงคลังก่อนเบิก` | `Number` | — | Initial Value: `[รหัสยา].[คงคลัง]` |
| `จำนวนเบิก` | `Number` | — | Initial Value: `MAX(0, [Min] - [คงคลังก่อนเบิก])` |
| `จำนวนจ่าย` | `Number` | — | Default: `0` (แก้ไขได้โดยคลังใหญ่) |
| `จำนวนรับเข้า` | `Number` | — | Default: `0` (แก้ไขได้เมื่อตรวจรับ) |
| `หมายเหตุรายการ` | `Text` | — | — |

---

## 3. Slices ที่แนะนำ (Data > Slices)

1. **`ยาต่ำกว่า Min`** (Table: `Drugs_Master`)
   - Row filter: `[คงคลัง] < [Min]`
2. **`ยาหมดสต็อก`** (Table: `Drugs_Master`)
   - Row filter: `[คงคลัง] <= 0`
3. **`ใบเบิกรอจ่าย`** (Table: `Requisitions`)
   - Row filter: `[สถานะ] = "รอจ่าย"`
4. **`ใบเบิกรอรับเข้า`** (Table: `Requisitions`)
   - Row filter: `[สถานะ] = "จ่ายแล้ว"`

---

## 4. เชื่อมต่อ Google Apps Script ผ่าน Automation Bots (Webhook)

ไปที่ **Automation > Bots > + New Bot**

> หมายเหตุ: สามารถเรียกใช้ Apps Script ได้ 2 วิธี
> - **วิธี A (แนะนำ — Webhook)**: ใช้กับ Web App URL ที่ deploy จาก `gas/Code.gs` (รองรับทั้ง API_TOKEN และคืนค่า PDF URL)
> - **วิธี B (Native Apps Script Task)**: ใน AppSheet เลือก *Call a script* แล้วผูกตรงกับฟังก์ชัน `generatePdfReport_` (ต้องเปิด Apps Script permissions และส่งพารามิเตอร์ `reqId`)

### Bot 1: สร้าง PDF ใบเบิกยาอัตโนมัติ (เมื่อกดบันทึกหรือเปลี่ยนสถานะ)
- **Event**: `Data change` → `Requisitions` → `Adds` หรือ `Updates` (`[_THISROW_BEFORE].[สถานะ] <> [_THISROW_AFTER].[สถานะ]`)
- **Task**: `Call a webhook`
  - **URL**: `https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec`
  - **HTTP Verb**: `POST`
  - **HTTP Content Type**: `JSON`
  - **Body**: คัดลอก `appsheet_pdf` จากไฟล์ [`webhook_templates.json`](./webhook_templates.json)

### Bot 2: จ่ายยาแล้ว (เปลี่ยนสถานะเป็น `จ่ายแล้ว`)
- **Event**: `Updates only` บน `Requisitions`
  - Condition: `AND([_THISROW_BEFORE].[สถานะ] <> "จ่ายแล้ว", [สถานะ] = "จ่ายแล้ว")`
- **Body**: คัดลอก `appsheet_dispense` จากไฟล์ [`webhook_templates.json`](./webhook_templates.json)

### Bot 3: รับเข้าคลังและบวกสต็อกอัตโนมัติ
- **Event**: `Updates only` บน `Requisitions`
  - Condition: `AND([_THISROW_BEFORE].[สถานะ] <> "รับเข้าคลังแล้ว", [สถานะ] = "รับเข้าคลังแล้ว")`
- **Body**: คัดลอก `appsheet_receive` จากไฟล์ [`webhook_templates.json`](./webhook_templates.json)
- GAS จะบวก `คงคลัง` ใน `Drugs_Master` + บันทึก `Stock_Transactions` + อัปเดตชีตพิมพ์ให้โดยอัตโนมัติ!

---

## 5. Views & UX ที่แนะนำ

1. **คลังยา** (Deck/Table View → `Drugs_Master`, Group by `สถานะสต็อก`)
2. **เบิกด่วน (ต่ำกว่า Min)** (Table View → Slice `ยาต่ำกว่า Min`)
3. **ใบเบิกยา** (Deck View → `Requisitions`, Sort by `วันที่เบิก` Descending)
4. **สร้างใบเบิกใหม่** (Form View → `Requisitions`)
5. **ความเคลื่อนไหวสต็อก** (Table View → `Stock_Transactions`, Sort by `วันที่เวลา` Descending)

### Format Rules (สีสถานะ)
- `[สถานะสต็อก] = "หมดสต็อก"` → สีแดง `#dc2626` + ไอคอนเตือน
- `[สถานะสต็อก] = "ต่ำกว่า Min"` → สีส้มอำพัน `#d97706`
- `[สถานะสต็อก] = "ปกติ"` → สีเขียว `#16a34a`
