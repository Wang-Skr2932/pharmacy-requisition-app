# คู่มือตั้งค่าแจ้งเตือนรายการเบิกยาผ่าน LINE Messaging API

> **สำคัญ:** บริการ **LINE Notify ยุติให้บริการถาวรแล้วตั้งแต่วันที่ 31 มีนาคม 2568 (2025)** ระบบนี้จึงใช้ **LINE Messaging API** ผ่าน **LINE Official Account (LINE OA)** แทน (สมัครฟรี)

## โควตาการใช้งาน (ประเทศไทย)
- แพ็กเกจ **Free**: ส่งแจ้งเตือนแบบ **Push** ได้ฟรี **300 ข้อความ/เดือน** *(นับตามจำนวนผู้รับ เช่น ส่งเข้ากลุ่มที่มีสมาชิก 5 คน นับเป็น 5 ข้อความ — ไม่สามารถซื้อข้อความเพิ่มบนแพ็กเกจ Free)*
- ข้อความตอบกลับแบบ **Reply** (เมื่อสมาชิกพิมพ์คำสั่งในแชท) **ฟรีไม่จำกัด ไม่หักโควตา!**
  - พิมพ์ `#id` → บอทบอก Group ID / User ID ให้ทันที
  - พิมพ์ `สรุปยา` หรือ `ยาหมด` → บอทดึงรายการยาต่ำกว่า Min จาก Google Sheets ตอบกลับฟรี
  - พิมพ์ `ใบเบิกล่าสุด` → บอทสรุปใบเบิกล่าสุดตอบกลับฟรี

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
1. **สร้างใบเบิกยาใหม่** (จากเว็บแอปฯ หรือ AppSheet Bot `appsheet_notify_new`): ส่งเลขที่ใบเบิก ผู้เบิก รายการยาทั้งหมด จำนวนเบิก คงคลัง และลิงก์เปิด Google Sheet
2. **บันทึกจ่ายยาแล้ว**: ส่งรายการที่จ่ายจริงและชื่อเภสัชกรผู้จ่าย
3. **รับยาเข้าคลังย่อยแล้ว**: ยืนยันจำนวนรายการที่บวกสต็อกอัปเดตเรียบร้อย
4. *(ตัวเลือก)* **แจ้งเตือนยาต่ำกว่า Min ทุกเช้า**: ใน Apps Script → **Triggers > + Add Trigger** → เลือกฟังก์ชัน `sendLowStockLineSummary` → Time-driven → Day timer → `8am to 9am`

---

## ตัวอย่างข้อความที่ส่งเข้า LINE

```text
📋 แจ้งเตือนใบเบิกยาใหม่
เลขที่: REQ-20261225-001
วันที่: 2026-12-25
หน่วยงาน: คลังยาย่อย / ห้องจ่ายยา
ผู้เบิก: ภญ.สมหญิง ใจดี
สถานะ: รอจ่าย
────────────────
รายการที่เบิก (3 รายการ):
1. *Albendazole suspension 100mg/5ml 20ml — เบิก 50 [คงคลัง 0]
2. *Paracetamol syr 120mg/5ml 60ml — เบิก 450 [คงคลัง 50]
3. *Salbutamol syrup 60 ml. — เบิก 200 [คงคลัง 0]
────────────────
รวมจำนวนเบิก: 700 หน่วย
ดูข้อมูล: https://docs.google.com/spreadsheets/d/1CbDK9GOfmr9hOrQrshxHLIItEoVZWmeegcCONCr5nhA/edit
```
