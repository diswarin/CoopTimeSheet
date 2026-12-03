<div align="center">

<img src="public/logo.png" alt="CoopTimeSheet" width="120" />

# CoopTimeSheet

### บันทึกเวลาฝึกงานจากเว็บ, LINE และ Discord

**เข้างานแล้วบันทึกทันที รวมชั่วโมงในตารางเดียว ลงนามดิจิทัล พิมพ์ใบส่ง A4 และซิงค์ Google Sheets**

เปิดโหมด Demo ได้ทันทีโดยไม่ต้องสมัคร LINE หรือ Discord

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Live](https://img.shields.io/badge/Live-coop.mrdiswarin.com-0F766E)](https://coop.mrdiswarin.com)

</div>

---

<div align="center">

<sub><b>จัดทำโดย</b></sub>

**[Diswarin](https://mrdiswarin.com)**

<sub>LINE: tanapop · <a href="mailto:mrdiswarin@gmail.com">mrdiswarin@gmail.com</a> · <a href="https://mrdiswarin.com">mrdiswarin.com</a></sub>

</div>

---

<br />

<div align="center">

## สองทางให้เลือก

**ขึ้นเป็นเว็บบนโฮสต์ หรือเปิดแอปฟรีบน AppSheet**

</div>

<br />

เลือกทางเดียวก็ใช้งานได้ ใช้ร่วมกันได้เมื่อต้องการให้ข้อมูลจากเว็บไปโผล่ในแอป

- **ทางโฮสต์** ให้หน้าเว็บ, ล็อกอิน LINE, บอท LINE และ Discord, พี่เลี้ยงลงนามบนเว็บ รันด้วย PHP บน shared hosting หรือ Node บนเครื่องที่เปิดค้างไว้ได้
- **ทาง AppSheet** เปิดแอปจาก Google Sheet ในบัญชี Google ของเจ้าของชีต ใช้ไฟล์ `google-apps-script/Code.gs` ไฟล์เดียว ไม่ต้องเช่าโฮสต์และไม่ใช้ PHP

**[→ เลือกทางติดตั้ง](docs/SETUP.md)**

อย่ากดปุ่ม Deploy ใน AppSheet ถ้ายังไม่ต้องการเสียเงิน ทดสอบฟรีได้สูงสุด 10 คน และเปิด Personal use only แล้วใช้ถาวรได้ 3 คน

---

## ตารางเวลาเดียวจากทุกช่องทาง

นักศึกษาและพี่เลี้ยงลงเวลาได้จากหน้าเว็บ แชท LINE หรือคำสั่ง Discord แล้วรายการไปอยู่ในตารางเดียวกัน พร้อมสถานะรอลงนามและใบส่งที่พิมพ์ได้

---

## ทำอะไรได้

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/sign-in.png" width="220" alt="หน้าเข้าสู่ระบบบนมือถือ" /><br /><b>เข้าสู่ระบบ</b></td>
    <td align="center"><img src="docs/screenshots/student-timesheet.png" width="460" alt="หน้าลงเวลาของนักศึกษา" /><br /><b>ลงเวลาบนเว็บ</b></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/supervisor-review.jpg" width="680" alt="รายชื่อนักศึกษาและตารางเวลาของ Super Admin" /><br /><b>พี่เลี้ยงและ Super Admin</b></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/signature-pad.png" width="520" alt="หน้าต่างลงลายมือชื่อผู้อนุมัติ" /><br /><b>ลงนามดิจิทัล</b></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/screenshots/discord-notice.png" width="320" alt="ข้อความแจ้งเตือนของบอทใน Discord" /><br /><b>แจ้งเตือนใน Discord</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/sheets-settings.png" width="340" alt="หน้าต่างตั้งค่า Google Sheets" /><br /><b>เชื่อม Google Sheets</b></td>
    <td align="center"><img src="docs/screenshots/google-sheet.png" width="340" alt="แบบฟอร์มบันทึกเวลาใน Google Sheets" /><br /><b>แบบฟอร์มในชีต</b></td>
  </tr>
</table>
</div>

**ลงเวลาเข้างานทันที** — กดเข้างานแล้วระบบบันทึกวันและเวลาเข้าในแถวนั้น สถานะเป็นกำลังปฏิบัติงาน โดยยังไม่ต้องกดออกงาน

**ออกงานในแถวเดิม** — เติมเวลาออก งานที่ทำ และพักเที่ยง ชั่วโมงสุทธิคิดจาก `(เวลาออก − เวลาเข้า) − พักเที่ยง`

**สามบทบาท** — นักศึกษาลงเวลาของตัวเอง พี่เลี้ยงเห็นนักศึกษาทุกคนและลงนามได้ Super Admin ดูทั้งระบบและลบข้อมูลตัวอย่างได้

**ลงนามดิจิทัล** — พี่เลี้ยงเซ็นบน Signature Pad ได้ทีละรายการหรือหลายรายการ พร้อมส่งกลับให้แก้พร้อมหมายเหตุ

**ใบส่งและไฟล์** — พิมพ์ใบส่งฝึกงาน A4 หรือ PDF และส่งออก Excel หรือ CSV

**LINE และ Discord** — ผูกบัญชีด้วย `ผูกบัญชี <รหัส>` พี่เลี้ยงพิมพ์ `ผูกพี่เลี้ยง` เพื่อรับแจ้งเตือนเมื่อมีเข้างาน ออกงาน หรือผู้ใช้ใหม่

**Google Sheets** — ซิงค์อัตโนมัติผ่าน Apps Script โดยไม่ต้องใช้ Google API Key

---

## เทียบสองทาง

| | ทางโฮสต์ | ทาง AppSheet |
|---|---|---|
| ผู้ใช้เปิด | หน้าเว็บ, LINE, Discord | แอป AppSheet |
| ไฟล์หลัก | `src/` กับ `hosting/` หรือ `server/` | `google-apps-script/Code.gs` |
| ค่าโฮสต์ | ตามโฮสต์ที่ใช้ | ไม่ต้องเช่าโฮสต์ |
| จำนวนคนบนแผนฟรี | ตามโฮสต์ | ทดสอบ 10 คน หรือ Personal use only 3 คน |
| คู่มือ | [HOST.md](docs/HOST.md) | [APPSHEET.md](docs/APPSHEET.md) |

ในทางโฮสต์ เลือกตัวรันได้สองแบบ

| ตัวรัน | เหมาะกับ | วิธีรัน |
|---|---|---|
| Node (`server/`) | พัฒนาในเครื่อง หรือ VPS | `npm run dev:server` |
| PHP (`hosting/`) | Shared hosting ที่เสิร์ฟ static และ PHP | build แล้วอัปโหลดคู่กับโฟลเดอร์ `hosting/` |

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

แผนภาพนี้เป็นทางโฮสต์ ทาง AppSheet เปิดแอปจากสมุด Google Sheet โดยตรง

---

<a name="install"></a>
## ติดตั้ง

<div align="center">

**[เปิดเว็บที่ใช้อยู่](https://coop.mrdiswarin.com)** · **[เลือกทางติดตั้ง](docs/SETUP.md)**

</div>

### รันบนเครื่อง

ต้องมี [Node.js](https://nodejs.org/) 20 ขึ้นไป

```bash
git clone https://github.com/diswarin/CoopTimeSheet.git
cd CoopTimeSheet
npm install
cp .env.example .env
npm run dev
```

เปิด [http://localhost:5173](http://localhost:5173) แล้วคลิกบัญชีตัวอย่างทางขวาของหน้าเข้าสู่ระบบ

ทดสอบบอทและสุขภาพเซิร์ฟเวอร์ในอีกเทอร์มินัล:

```bash
npm run dev:server
curl http://127.0.0.1:3001/api/health
```

### บัญชีทดลองในโหมด Demo

| บทบาท | ใคร | ใช้ทำอะไร |
|---|---|---|
| นักศึกษา | นายธนากร ศรีสุข (65011024) | ลงเวลา, แก้หัวเอกสาร, พิมพ์ใบส่ง |
| นักศึกษา | นางสาวพิมพ์ชนก วัฒนา (65011089) | เหมือนด้านบน |
| พี่เลี้ยง | คุณกิตติพงษ์ ใจดี | ตรวจเวลาและลงนาม |
| Super Admin | ปุ่มผู้ดูแลบนหน้าล็อกอิน | ใส่ PIN จาก `SUPER_ADMIN_PIN` ใน `.env` |

โหมด Production ปิดบัญชีตัวอย่าง เหลือทางเข้าด้วย LINE และ Super Admin

### คำสั่งที่ใช้บ่อย

| คำสั่ง | โหมด |
|---|---|
| `npm run dev` | หน้าเว็บ Demo |
| `npm run dev:prod` | หน้าเว็บ Production |
| `npm run dev:server` | บอทเซิร์ฟเวอร์ Demo |
| `npm run dev:server:prod` | บอทเซิร์ฟเวอร์ Production |
| `npm run build` | build Production |
| `npm run build:demo` | build Demo |
| `npm test` | Vitest |

ค่าโหมดอยู่ใน `.env.demo` และ `.env.production` โทเคนอยู่ใน `.env`  
`IS_DEMO=true` บังคับเป็น Demo และ `IS_DEMO=false` บังคับเป็น Production

คำสั่งแชท:

```
ผูกบัญชี 65011024
เข้างาน
ออกงาน 1 พัฒนา API
ลงเวลา 08:30-17:30 1 ทดสอบระบบ
สรุป
```

ฝั่ง Discord ใช้ `/link` `/checkin` `/checkout` `/log` `/status` ได้เช่นกัน

---

## เทสต์

```bash
npm test
```

Vitest ครอบคลุมการรวมรายชื่อนักศึกษา การคำนวณชั่วโมง คำสั่งแชท และการเลือกคนรับแจ้งเตือน

---

## เอกสาร

| เอกสาร | คำอธิบาย |
|---|---|
| [เลือกทางติดตั้ง](docs/SETUP.md) | ทางโฮสต์หรือทาง AppSheet |
| [ทางโฮสต์](docs/HOST.md) | เว็บ, PHP หรือ Node, LINE, Discord, Sheets |
| [ทาง AppSheet](docs/APPSHEET.md) | แอปฟรีจาก Google Sheet |
| [วิธีใช้งาน](docs/USAGE.md) | ลงเวลา อนุมัติ พิมพ์ และคำสั่งแชท |
| [สัญญาอนุญาต](LICENSE) | MIT |

## โครงสร้างโปรเจกต์

```
src/                      หน้าเว็บ React
server/                   Bot Server (Express)
hosting/                  PHP API และ webhook สำหรับ shared hosting
google-apps-script/       Code.gs สำหรับ Google Sheets และ AppSheet
docs/                     คู่มือแยกตามทาง
public/logo.png           โลโก้
```

---

## ก่อนแชร์หรือขึ้นของจริง

ไฟล์เหล่านี้ถูก gitignore และห้าม commit:

- `.env`
- `hosting/private/secrets.php`
- `hosting/private/db.json`
- `server/data/`

บนโฮสต์ PHP ให้คัดลอก `hosting/private/secrets.example.php` เป็น `secrets.php` แล้วกรอกค่าบนเซิร์ฟเวอร์ เปลี่ยน `SUPER_ADMIN_PIN` และโดเมนใน `.env.production` ให้เป็นของตัวเองก่อนใช้งานจริง

---

## การร่วมพัฒนา

ฟอร์กแล้วเปิด pull request ได้ การติดตั้งและขอบเขตของแต่ละทางอยู่ใน [docs/SETUP.md](docs/SETUP.md)

---

## เครดิต

สร้างบนเครื่องมือเหล่านี้:
[React](https://react.dev/) · [Vite](https://vite.dev/) · [LINE Messaging API](https://developers.line.biz/) · [Discord](https://discord.com/developers/docs/intro) · [Google Apps Script](https://developers.google.com/apps-script) · [AppSheet](https://www.appsheet.com/)

---

## Star history

<a href="https://www.star-history.com/?repos=diswarin%2FCoopTimeSheet&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=diswarin/CoopTimeSheet&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=diswarin/CoopTimeSheet&type=date&legend=top-left" />
   <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=diswarin/CoopTimeSheet&type=date&legend=top-left" />
 </picture>
</a>

<div align="center">

**CoopTimeSheet** — เวลาฝึกงานอยู่ในตารางเดียว ไม่ว่าจะลงจากเว็บ แชท หรือแอป

[เลือกทางติดตั้ง](docs/SETUP.md) · [ติดต่อผู้พัฒนา](https://mrdiswarin.com)

</div>
