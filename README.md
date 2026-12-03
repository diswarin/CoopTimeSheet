# CoopTimeSheet

ระบบบันทึกเวลาฝึกงาน / สหกิจศึกษา ลงเวลาได้ 3 ช่องทาง **Web Portal · LINE OA · Discord** แล้วรวมเข้าตารางเดียว พร้อมลงนามดิจิทัล พิมพ์ใบส่ง A4 และซิงค์ Google Sheets

ใช้โหมด Demo ได้ทันทีโดยไม่ต้องสมัคร LINE หรือ Discord

## สารบัญ

- [ทำอะไรได้บ้าง](#ทำอะไรได้บ้าง)
- [เริ่มใช้งานใน 3 คำสั่ง](#เริ่มใช้งานใน-3-คำสั่ง)
- [บัญชีทดลอง (โหมด Demo)](#บัญชีทดลอง-โหมด-demo)
- [สถาปัตยกรรม](#สถาปัตยกรรม)
- [คู่มือฉบับเต็ม](#คู่มือฉบับเต็ม)
- [คำสั่ง npm](#คำสั่ง-npm)
- [โครงสร้างโปรเจกต์](#โครงสร้างโปรเจกต์)
- [ก่อน push ขึ้น GitHub](#ก่อน-push-ขึ้น-github)

## ทำอะไรได้บ้าง

- ลงเวลาเข้า-ออกแบบเรียลไทม์ หรือบันทึกย้อนหลัง
- คำนวณชั่วโมงสุทธิอัตโนมัติ `(ออก − เข้า) − พักเที่ยง`
- 3 บทบาท: นักศึกษา, พี่เลี้ยง, Super Admin
- พี่เลี้ยงอนุมัติรายการด้วย Signature Pad (รายวันหรือหลายรายการพร้อมกัน)
- ส่งกลับให้แก้ พร้อมหมายเหตุ
- พิมพ์ใบส่งฝึกงาน A4 / PDF และส่งออก Excel / CSV
- ลงเวลาผ่าน LINE ด้วยภาษาไทย (`เข้างาน`, `ออกงาน`, `สรุป`, …)
- ลงเวลาผ่าน Discord Slash Command (`/checkin`, `/checkout`, `/log`, `/status`)
- ซิงค์ขึ้น Google Sheets อัตโนมัติผ่าน Apps Script ไม่ต้องใช้ API Key
- เปิดใช้ฟรีบน AppSheet จากสมุดตารางที่สคริปต์เตรียมให้ โดยไม่ต้องเช่าโฮสต์เพิ่ม

## เริ่มใช้งานใน 3 คำสั่ง

ต้องมี [Node.js](https://nodejs.org/) 20 ขึ้นไป

```bash
npm install
cp .env.example .env
npm run dev
```

เปิด [http://localhost:5173](http://localhost:5173) แล้วคลิกบัญชีตัวอย่างทางขวาของหน้าเข้าสู่ระบบ

ถ้าจะทดสอบบอท / ตรวจ PIN Super Admin / สุขภาพเซิร์ฟเวอร์ ให้เปิดอีกเทอร์มินัล:

```bash
npm run dev:server
```

จากนั้นเปิด [http://127.0.0.1:3001/api/health](http://127.0.0.1:3001/api/health) ควรได้ `{"ok":true,...}`

ขึ้นของจริง (ไม่มีบัญชีตัวอย่าง):

```bash
npm run build
```

รายละเอียดติดตั้ง LINE, Discord, Google Sheets และการขึ้นโฮสต์อยู่ที่ [docs/SETUP.md](docs/SETUP.md)

## บัญชีทดลอง (โหมด Demo)

โหมด Demo มีข้อมูลจำลองให้คลิกเข้าได้เลย ไม่ต้องจำรหัสผ่าน

| บทบาท | ใคร | ใช้ทำอะไร |
|---|---|---|
| นักศึกษา | นายธนากร ศรีสุข (65011024) | ลงเวลา, แก้หัวเอกสาร, พิมพ์ใบส่ง |
| นักศึกษา | นางสาวพิมพ์ชนก วัฒนา (65011089) | เหมือนด้านบน |
| พี่เลี้ยง | คุณกิตติพงษ์ ใจดี | ตรวจเวลาและลงนาม |
| Super Admin | ปุ่มผู้ดูแลบนหน้าล็อกอิน | ใส่ PIN จาก `SUPER_ADMIN_PIN` ใน `.env` |

โหมด Production ปิดบัญชีตัวอย่าง เหลือทางเข้าด้วย LINE และ Super Admin

## สถาปัตยกรรม

```mermaid
flowchart LR
  student[นักศึกษา / พี่เลี้ยง]
  web[Web Portal]
  line[LINE OA]
  discord[Discord]
  server[Bot Server Node หรือ PHP]
  sheets[Google Sheets]

  student --> web
  student --> line
  student --> discord
  web --> server
  line --> server
  discord --> server
  server --> sheets
```

มี 2 แบบให้เลือกตามโฮสต์:

| แบบ | เหมาะกับ | วิธีรัน |
|---|---|---|
| AppSheet | ใช้ฟรีจาก Google Sheet ไม่ต้องเช่าโฮสต์ | เมนู CoopTimeSheet → เตรียมสมุด AppSheet แล้ว Create an app |
| Node (`server/`) | พัฒนาในเครื่อง หรือ VPS ที่รันโปรเซสค้างได้ | `npm run dev:server` |
| PHP (`hosting/`) | Shared hosting ที่เสิร์ฟ static + PHP | build หน้าเว็บแล้วอัปโหลดคู่กับโฟลเดอร์ `hosting/` |

ทั้งสองแบบใช้ชุดคำสั่งแชทเดียวกัน และซิงค์ชีตชุดเดียวกัน

## คู่มือฉบับเต็ม

| เอกสาร | สำหรับใคร |
|---|---|
| [docs/USAGE.md](docs/USAGE.md) | นักศึกษา พี่เลี้ยง ผู้ดูแล — วิธีลงเวลา อนุมัติ พิมพ์ และคำสั่งแชท |
| [docs/SETUP.md](docs/SETUP.md) | คนที่เอา repo ไปติดตั้งเอง — env, LINE, Discord, Sheets, AppSheet, ขึ้นโฮสต์ |

คำสั่งแชทที่ใช้บ่อย:

```
ผูกบัญชี 65011024
เข้างาน
ออกงาน 1 พัฒนา API
ลงเวลา 08:30-17:30 1 ทดสอบระบบ
สรุป
```

ฝั่ง Discord ใช้ `/link` `/checkin` `/checkout` `/log` `/status` ได้เช่นกัน

## คำสั่ง npm

| คำสั่ง | โหมด |
|---|---|
| `npm run dev` | หน้าเว็บ Demo |
| `npm run dev:prod` | หน้าเว็บ Production |
| `npm run dev:server` | บอทเซิร์ฟเวอร์ Demo |
| `npm run dev:server:prod` | บอทเซิร์ฟเวอร์ Production |
| `npm run build` | build Production |
| `npm run build:demo` | build Demo |
| `npm test` | Vitest |

ค่าโหมดอยู่ใน `.env.demo` และ `.env.production` โทเคนลับอยู่ใน `.env`  
`IS_DEMO=true` ใน `.env` บังคับเป็น Demo และ `IS_DEMO=false` บังคับเป็น Production

## โครงสร้างโปรเจกต์

```
src/                      หน้าเว็บ React
server/                   Bot Server (Express) webhook / OAuth / Discord Gateway
hosting/                  PHP API + webhook สำหรับ shared hosting
google-apps-script/       Code.gs สำหรับ Google Sheets
docs/                     คู่มือการใช้งานและการติดตั้ง
.env.example              เทมเพลตความลับ (คัดลอกเป็น .env)
hosting/private/secrets.example.php
```

## ก่อน push ขึ้น GitHub

ไฟล์เหล่านี้ถูก gitignore อยู่แล้ว และ**ห้าม** commit:

- `.env`
- `hosting/private/secrets.php`
- `hosting/private/db.json`
- `server/data/`

ตอนขึ้นโฮสต์ PHP ให้คัดลอก `hosting/private/secrets.example.php` เป็น `secrets.php` บนเซิร์ฟเวอร์แล้วกรอกค่าเอง

เปลี่ยน `SUPER_ADMIN_PIN` และโดเมนใน `.env.production` ให้เป็นของตัวเองก่อนใช้งานจริง
