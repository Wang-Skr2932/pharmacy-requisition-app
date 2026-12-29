# คู่มือตั้งค่าแจ้งเตือนรายการเบิกยาผ่าน LINE Messaging API

> **สำคัญ:** บริการ **LINE Notify ยุติให้บริการถาวรแล้วตั้งแต่วันที่ 31 มีนาคม 2568 (2025)** ระบบนี้จึงใช้ **LINE Messaging API** ผ่าน **LINE Official Account (LINE OA)** แทน (สมัครฟรี)

## โควตาการใช้งาน (ประเทศไทย)
- แพ็กเกจ **Free**: ส่งแจ้งเตือนแบบ **Push** ได้ฟรี **300 ข้อความ/เดือน** *(นับตามจำนวนผู้รับ เช่น ส่งเข้ากลุ่มที่มีสมาชิก 5 คน นับเป็น 5 ข้อความ — ไม่สามารถซื้อข้อความเพิ่มบนแพ็กเกจ Free)*
- ข้อความตอบกลับแบบ **Reply** (เมื่อสมาชิกพิมพ์คำสั่งในแชท) **ฟรีไม่จำกัด ไม่หักโควตา!**
  - พิมพ์ `#id` → บอทบอก Group ID / User ID ให้ทันที
  - พิมพ์ `สรุปยา` หรือ `ยาหมด` → บอทดึงรายการยาต่ำกว่า Min จาก Google Sheets ตอบกลับฟรี
  - พิมพ์ `ใบเบิกล่าสุด` → บอทส่งรายการยาและจำนวนเบิกของใบเบิกล่าสุดตอบกลับฟรี
  - พิมพ์ `ใบเบิก` หรือ `รายการใบเบิก` → บอทแสดงเลขที่ใบเบิกล่าสุด 10 ใบ
  - พิมพ์เลขที่ใบเบิก เช่น `REQ-20261225-001` → บอทส่งรายการยาและจำนวนเบิกตามใบเบิกนั้นตอบกลับฟรี

---

## ขั้นตอนตั้งค่า (5 นาที)

### 1. สร้าง LINE Official Account & เปิด Messaging API
1. สมัครบัญชี LINE OA ฟรีที่ [manager.line.biz](https://manager.line.biz)
2. ไปที่ **Settings > Response settings**
   - เปิด **Allow bot to join group chats** (ถ้าต้องการส่งเข้ากลุ่มฝ่ายเภสัชฯ)
   - เปิด **Webhooks**
   - ปิด **Auto-response messages** (กันข้อความอัตโนมัติตีกัน)
3. ไปที่ **Settings > Messaging API** → กด **Enable Messaging API** → เลือก/สร้าง Provider
4. เปิด [LINE Developers Console](https://developers.line.biz/console/) → เลือก Channel ที่สร้างไว้ → แท็บ **Messaging API**
   - เลื่อนไปด้านล่างกด **Issue** ที่หัวข้อ **Channel access token (long-lived)** แล้วคัดลอกเก็บไว้

### 2. อัปเดตโค้ด Google Apps Script
1. เปิด Google Sheet `ระบบเบิกยาฝ่ายเภสัชกรรม` → **Extensions > Apps Script**
2. เพิ่มไฟล์ใหม่ชื่อ `LineService.gs` แล้วคัดลอกโค้ดจาก [`gas/LineService.gs`](../gas/LineService.gs) ไปวาง
3. อัปเดตไฟล์ `Code.gs` และ `Setup.gs` ให้เป็นเวอร์ชันล่าสุดจาก Repo นี้
4. กด **Deploy > Manage deployments > Edit (ดินสอ) > New version > Deploy** แล้วคัดลอก **Web App URL**

### 3. หา Group ID / User ID แบบง่ายที่สุด
1. ใน LINE Developers Console → แท็บ **Messaging API** → ช่อง **Webhook URL** ให้วาง **Web App URL** ของ Google Apps Script แล้วกด **Update** → เปิด **Use webhook** → กด **Verify**
   *(หมายเหตุ: เนื่องจาก Google Apps Script Web App ไม่สามารถอ่าน HTTP header `X-Line-Signature` ได้ แนะนำให้จำกัดคำสั่งที่ใช้ได้เฉพาะข้อมูลคลังยาที่ไม่ใช่ข้อมูลส่วนบุคคลผู้ป่วย)*
2. เชิญบอทเข้า **กลุ่มฝ่ายเภสัชฯ** (หรือแอดเป็นเพื่อนส่วนตัว)
3. พิมพ์คำว่า **`#id`** ในแชทนั้น → บอทจะตอบกลับ `Group ID` (ขึ้นต้นด้วย `C...`) หรือ `User ID` (ขึ้นต้นด้วย `U...`) ทันที!

### 4. ใส่ค่า Token และ Group ID ใน Google Apps Script
ไปที่ **Project Settings (เฟือง) > Script Properties > Add script property**:

| Property | Value |
|---|---|
| `LINE_CHANNEL_ACCESS_TOKEN` | Token จากขั้นตอนที่ 1 |
| `LINE_TARGET_ID` | Group ID (`C...`) หรือ User ID (`U...`) *(ใส่ได้หลายค่า คั่นด้วย `,`)* |

### 5. ทดสอบส่งแจ้งเตือน
- เปิด Google Sheet → รีเฟรชหน้าเว็บ → เมนู **`🏥 ระบบเบิกยา` > `4. ทดสอบส่งแจ้งเตือน LINE`**
- หรือกดปุ่ม **ทดสอบส่ง LINE** ในแท็บ **เชื่อมต่อ GAS / AppSheet / GitHub** บนเว็บแอปฯ

---

## เหตุการณ์ที่จะส่งแจ้งเตือนอัตโนมัติ
1. **สร้างใบเบิกยาใหม่** (จากเว็บแอปฯ หรือ AppSheet Bot `appsheet_notify_new`): สร้างไฟล์ PDF อัตโนมัติลง Google Drive แล้วส่งรายการยาทั้งหมดพร้อมจำนวนเบิกและหน่วยนับ **แนบการ์ดเปิดไฟล์ PDF ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม**
2. **บันทึกจ่ายยาแล้ว**: สร้าง PDF ฉบับอัปเดตและส่งรายการยาพร้อมจำนวนเบิกและจำนวนจ่ายจริง + การ์ดไฟล์ PDF
3. **รับยาเข้าคลังย่อยแล้ว**: สร้าง PDF ฉบับอัปเดตและส่งรายการยาพร้อมจำนวนเบิก จำนวนจ่าย และจำนวนรับเข้าจริง + การ์ดไฟล์ PDF
4. **ส่งย้อนหลังตามใบเบิกที่ต้องการ**:
   - บนเว็บแอปฯ แท็บ **ใบเบิกยา**: กดปุ่ม **ส่งเข้า LINE** หรือ **คัดลอกข้อความ LINE** (ใช้ได้แม้โหมด Offline)
   - ใน Google Sheet: เมนู **`🏥 ระบบเบิกยา` > `6. ส่งใบเบิกยาล่าสุดเข้า LINE`** หรือ **`7. ส่งใบเบิกตามเลขที่เข้า LINE`**
5. *(ตัวเลือก)* **แจ้งเตือนยาต่ำกว่า Min ทุกเช้า**: ใน Apps Script → **Triggers > + Add Trigger** → เลือกฟังก์ชัน `sendLowStockLineSummary` → Time-driven → Day timer → `8am to 9am`

> หมายเหตุ: เนื่องจาก LINE Messaging API ไม่รองรับการส่งไฟล์ PDF เป็น attachment แบบ `type: "file"` โดยตรง ระบบจึงสร้างไฟล์ PDF ที่เปิดได้ด้วยลิงก์ (`ANYONE_WITH_LINK`) และส่งเป็น **Flex Card ปุ่ม `เปิดไฟล์ PDF`** คู่กับลิงก์ในข้อความ (นับโควตาเพียง 1 ข้อความ/ผู้รับ)

---

## ตัวอย่างข้อความที่ส่งเข้า LINE

```text
📋 แจ้งเตือนใบเบิกยาใหม่
เลขที่: REQ-20261225-001
วันที่: 2026-12-25
หน่วยงาน: คลังยาย่อย / ห้องจ่ายยา
ผู้เบิก: สุกรี มามะแตฮะ
สถานะ: รอจ่าย
────────────────
รายการยาที่เบิก (4 รายการ):
1. *Aluminium & Magnesium susp  240 ml syrup
   เบิก 60 ขวด
2. *Glyceryl Gluconate 100 mg/5ml syrub
   เบิก 200 ขวด
3. *Hyoscine-n-butyl Br 5 mg./5ml 30 ml. syrup
   เบิก 50 ขวด
4. *Multivitamin dry syr 60ml
   เบิก 50 ขวด
────────────────
ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม (PDF):
https://drive.google.com/file/d/1HrfibyVaN7Q-lc3958CRAz7tVGgAJulx/view?usp=drivesdk
```
*(พร้อมการ์ดปุ่มกด `📄 ไฟล์ใบเบิกเวชภัณฑ์ฝ่ายเภสัชกรรม` → **เปิดไฟล์ PDF**)*
