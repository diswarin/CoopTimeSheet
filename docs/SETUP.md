# คู่มือติดตั้ง CoopTimeSheet

คู่มือนี้สำหรับคนที่ clone โปรเจกต์ไปรันเอง วิธีใช้หน้าเว็บและคำสั่งแชทอยู่ที่ [USAGE.md](./USAGE.md)

## สิ่งที่ต้องมี

- Node.js 20 ขึ้นไป และ npm
- บัญชี Google (ถ้าจะซิงค์ Sheets)
- LINE Official Account + Messaging API (ถ้าจะใช้บอท LINE)
- Discord Application (ถ้าจะใช้บอท Discord)
- สำหรับขึ้นโฮสต์จริง: เว็บโฮสติ้งที่รัน PHP ได้และเปิด `mod_rewrite` หรือเครื่องที่รัน Node ค้างไว้

ไม่จำเป็นต้องมีครบทุกอย่างตั้งแต่แรก รันโหมด Demo ได้โดยไม่ใส่โทเคนใด ๆ

---

## 1. รันบนเครื่อง (โหมด Demo)

```bash
git clone <url-ของ-repo>
cd Agent01
npm install
cp .env.example .env
npm run dev
```

เปิด [http://localhost:5173](http://localhost:5173)

ถ้าต้องการทดสอบบอทในเครื่องด้วย (OAuth, webhook, health check) เปิดอีกเทอร์มินัล:

```bash
npm run dev:server
```

Bot Server ฟังที่ [http://127.0.0.1:3001](http://127.0.0.1:3001)

ตรวจสุขภาพเซิร์ฟเวอร์:

```bash
curl http://127.0.0.1:3001/api/health
```

รันเทสต์:

```bash
npm test
```

### คำสั่งที่ใช้บ่อย

| คำสั่ง | ความหมาย |
|---|---|
| `npm run dev` | หน้าเว็บ Demo มีบัญชีตัวอย่าง |
| `npm run dev:prod` | หน้าเว็บ Production ไม่มีบัญชีตัวอย่าง |
| `npm run dev:server` | บอทเซิร์ฟเวอร์โหมด Demo |
| `npm run dev:server:prod` | บอทเซิร์ฟเวอร์โหมด Production |
| `npm run build` | build ไฟล์เว็บสำหรับขึ้นโฮสต์ (Production) |
| `npm run build:demo` | build โหมด Demo |
| `npm test` | รัน Vitest |

โหมดถูกกำหนดจาก `.env.demo` / `.env.production` ถ้าใส่ `IS_DEMO=true` หรือ `false` ใน `.env` จะทับค่าจากคำสั่ง npm

---

## 2. ไฟล์สภาพแวดล้อม

อย่า commit ไฟล์ `.env` และ `hosting/private/secrets.php`

### `.env` (ความลับและโทเคน)

คัดลอกจาก `.env.example` แล้วกรอกเฉพาะค่าที่ใช้จริง

| ตัวแปร | ใช้ทำอะไร |
|---|---|
| `PORT` | พอร์ต Bot Server (ค่าเริ่มต้น 3001) |
| `IS_DEMO` | `true` = Demo, `false` = Production (ทับโหมดจาก npm) |
| `SUPER_ADMIN_PIN` | PIN เข้า Super Admin จากหน้าล็อกอิน |
| `LINE_CHANNEL_ID` / `LINE_CHANNEL_SECRET` / `LINE_CHANNEL_ACCESS_TOKEN` | LINE Messaging API |
| `LINE_LOGIN_CHANNEL_ID` / `LINE_LOGIN_CHANNEL_SECRET` | LINE Login (เว้นว่างได้ ระบบจะใช้ค่า Messaging API) |
| `DISCORD_BOT_TOKEN` / `DISCORD_CLIENT_ID` / `DISCORD_GUILD_ID` | บอท Discord แบบ Gateway (Node) |
| `DISCORD_CHANNEL_ID` | ช่องที่ให้บอทแจ้งเตือน |
| `DISCORD_PUBLIC_KEY` | ตรวจลายเซ็น HTTP Interactions (`/webhooks/discord`) |
| `GOOGLE_APPS_SCRIPT_URL` | URL Web App ของ Apps Script |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth (ตอนนี้ปุ่มเข้าสู่ระบบด้วย Google ยังปิดในหน้าเว็บ) |

### `.env.demo` และ `.env.production` (URL ของโหมด)

แก้โดเมนของตัวเองใน `.env.production` ก่อนขึ้นของจริง:

```
APP_ENV=production
PORT=3001
VITE_APP_ENV=production
VITE_SHOW_DEMO_ACCOUNTS=false
VITE_BOT_SERVER_URL=https://your-domain.com
OAUTH_PUBLIC_URL=https://your-domain.com
WEB_APP_URL=https://your-domain.com
```

โหมด Demo ชี้ไปที่เครื่องท้องถิ่น:

```
VITE_BOT_SERVER_URL=http://127.0.0.1:3001
OAUTH_PUBLIC_URL=http://127.0.0.1:3001
WEB_APP_URL=http://localhost:5173
```

`VITE_*` ถูก bake ตอน `npm run build` ถ้าเปลี่ยน URL ต้อง build ใหม่

---

## 3. Google Sheets (Apps Script)

ไม่ต้องใช้ Google API Key

1. สร้าง Google Sheets เปล่า
2. เปิด **Extensions → Apps Script**
3. ลบโค้ดเดิม แล้ววางไฟล์ [`google-apps-script/Code.gs`](../google-apps-script/Code.gs) ทั้งไฟล์ แล้ว Save
4. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
5. คัดลอก URL ที่ลงท้ายด้วย `/exec`
6. ในเว็บกด **Sheets** วาง URL แล้วกดทดสอบการเชื่อมต่อ
7. (ทางเลือก) ใส่ URL เดียวกันใน `GOOGLE_APPS_SCRIPT_URL` ของ `.env` หรือ `sheetsUrl` ของ `secrets.php`

สคริปต์จะสร้างชีตสรุปรวม และชีตย่อยต่อนักศึกษาชื่อประมาณ `รหัส_ชื่อ`

จากหน้าเว็บก็คัดลอกโค้ด `Code.gs` ได้จากปุ่มในโมดัล Sheets

เมื่อมี Web App URL แล้ว เว็บจะซิงค์ชีตเองทุกครั้งที่เข้างาน ออกงาน แก้ไขรายการ มีนักศึกษาใหม่ หรือพี่เลี้ยงลงนาม ไม่ต้องกดซิงค์เอง

การอัปโหลดเว็บขึ้นโฮสต์ **ไม่ได้อัปเดต** Apps Script บน Google ถ้าแก้ `Code.gs` ต้องวางโค้ดใหม่ในชีตแล้ว Save เอง

### AppSheet (ทางที่ใช้ฟรี ไม่ต้องเช่าโฮสต์)

AppSheet สร้างแอปจาก Google Sheet ได้ในบัญชี Google ของเจ้าของชีต ใช้ตารางเรียบสองชีต คือ `นักศึกษา` และ `บันทึกเวลา` ไม่ใช้แบบฟอร์มพิมพ์ที่มีเซลล์ผสาน

1. วาง `Code.gs` ชุดล่าสุดแล้ว Save
2. รีเฟรชหน้า Google Sheet
3. เลือกเมนู **CoopTimeSheet → เตรียมสมุด AppSheet**
4. เปิดสมุดใหม่ที่สคริปต์สร้างให้
5. ในสมุดนั้นเลือก **ส่วนขยาย → AppSheet → Create an app**
6. ตั้งคอลัมน์รหัสนักศึกษาในตารางบันทึกเวลาให้ชี้ไปที่ตารางนักศึกษา

อย่ากดปุ่ม **Deploy** ใน AppSheet ถ้ายังไม่ต้องการเสียเงิน ขั้นนั้นเริ่มคิดไลเซนส์

| วิธีใช้ | ค่าใช้จ่าย | จำนวนคน |
|---|---|---|
| ทดสอบ โดยไม่กด Deploy | ฟรี | สูงสุด 10 คน |
| เปิด Settings → Information → Personal use only | ฟรีถาวร | สูงสุด 3 คน |
| กด Deploy แล้วซื้อแผน | คิดตามผู้ใช้ | ตามแผนที่เลือก |

หลังเตรียมสมุดแล้ว ทุกครั้งที่เว็บซิงค์ ระบบจะอัปเดตสมุด AppSheet ให้ด้วย แถวที่เพิ่มจากแอปโดยตรงจะยังอยู่

---

## 4. LINE Official Account

ใช้ 2 ส่วนที่แยกกันได้:

- **Messaging API** — รับคำสั่งลงเวลาในแชท
- **LINE Login** — ปุ่มเข้าสู่ระบบ/สมัครบนเว็บ

### Messaging API

1. สร้าง Provider และ Messaging API channel ที่ [LINE Developers](https://developers.line.biz/)
2. เปิด Messaging API แล้วคัดลอก Channel ID, Channel Secret, Channel Access Token
3. ใส่ค่าใน `.env` (หรือ `secrets.php` ถ้าขึ้น PHP)
4. ตั้ง Webhook URL:
   - รัน Node ในเครื่อง: ต้องมี URL สาธารณะชี้มาที่ `http://127.0.0.1:3001/webhooks/line` (เช่น ใช้ Cloudflare Tunnel / ngrok)
   - ขึ้นโฮสต์ PHP: `https://your-domain.com/webhooks/line`
5. เปิด Use webhook และปิด Auto-reply / Greeting ที่จะทับคำตอบของบอทถ้าไม่ต้องการ
6. นักศึกษาแอด OA แล้วพิมพ์ `ผูกบัญชี <รหัสนักศึกษา>`
7. พี่เลี้ยงแอด OA เดียวกันแล้วพิมพ์ `ผูกพี่เลี้ยง` เพื่อรับข้อความแจ้งเตือน

เมื่อมีคนเข้างาน ออกงาน บันทึกเวลา สมัครใหม่ ผูกบัญชี ลงนาม หรือถูกส่งกลับแก้ไข ระบบส่งข้อความหา LINE ของนักศึกษารายนั้น และพี่เลี้ยงที่ผูกไว้แล้ว คนที่ยังไม่พิมพ์คำสั่งผูกจะยังไม่ได้รับข้อความ

### LINE Login

1. สร้าง LINE Login channel (หรือใช้คู่กับ Messaging API ตามที่ LINE รองรับ)
2. ใส่ Callback URL:
   - เครื่องท้องถิ่น: `http://127.0.0.1:3001/auth/line/callback`
   - โฮสต์จริง: `https://your-domain.com/auth/line/callback`
3. ใส่ Channel ID/Secret ใน `LINE_LOGIN_*` หรือใช้ค่า Messaging API ก็ได้

`OAUTH_PUBLIC_URL` ต้องเป็น origin ที่ LINE เรียกกลับได้ และ `WEB_APP_URL` ต้องเป็น origin ของหน้าเว็บ

---

## 5. Discord

มี 2 วิธี เลือกอย่างใดอย่างหนึ่ง (หรือใช้คู่กันได้):

### ก. Gateway Bot (แนะนำตอนรัน Node ค้างไว้)

1. สร้าง Application ที่ [Discord Developer Portal](https://discord.com/developers/applications)
2. สร้าง Bot แล้วคัดลอก Token และ Application ID
3. ใส่ `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`
4. (แนะนำ) ใส่ `DISCORD_GUILD_ID` เพื่อลง Slash Command เฉพาะเซิร์ฟเวอร์นั้น จะขึ้นเร็วกว่าลงทั้งโลก
5. Invite บอทเข้าเซิร์ฟเวอร์ด้วยสิทธิ์ Slash Commands
6. รัน `npm run dev:server` — ระบบจะลงคำสั่ง `/link` `/checkin` `/checkout` `/log` `/status` ให้เอง

### ข. HTTP Interactions (ใช้กับโฮสต์ PHP ที่ไม่มีโปรเซสค้าง)

1. ใน Bot หน้า General Information คัดลอก Public Key ใส่ `DISCORD_PUBLIC_KEY`
2. ตั้ง Interactions Endpoint URL เป็น `https://your-domain.com/webhooks/discord`
3. Discord จะส่ง PING มาที่ endpoint นี้ ระบบตอบ type 1 ให้เอง

`DISCORD_CHANNEL_ID` คือห้องที่บอทโพสต์แจ้งเตือนเมื่อมีเข้างาน ออกงาน ผู้ใช้ใหม่ การผูกบัญชี การลงนาม หรือการส่งกลับแก้ไข ไม่ใช่ช่องทางลงเวลาของนักศึกษา บอทต้องมีสิทธิ์ส่งข้อความในห้องนั้น ถ้ายังสร้างห้องใหม่ไม่ได้ ให้ใช้ห้องที่บอทโพสต์ได้อยู่แล้ว เช่น `#ทั่วไป`

---

## 6. ขึ้นโฮสต์ด้วย PHP (โฟลเดอร์ `hosting/`)

เหมาะกับ shared hosting เช่น Hostinger ที่เสิร์ฟไฟล์ static + PHP ได้

1. แก้ `.env.production` ให้ชี้โดเมนตัวเอง
2. ตั้ง `SUPER_ADMIN_PIN` ใน `.env` แล้วรัน:

```bash
npm install
npm run build
```

ไฟล์เว็บอยู่ใน `dist/`

3. บนเซิร์ฟเวอร์ รวมไฟล์ดังนี้ที่ document root ของโดเมน:

```
index.html, assets/, logo, favicon   ← จาก dist/
api/  auth/  webhooks/  private/  .htaccess  ← จาก hosting/
```

4. คัดลอกเทมเพลตความลับ:

```bash
cp hosting/private/secrets.example.php hosting/private/secrets.php
```

แก้ค่าใน `secrets.php` บนเซิร์ฟเวอร์ อย่า commit ไฟล์นี้

5. ตรวจว่า Apache เปิด `mod_rewrite` และ `private/` ถูกบล็อก (มี `.htaccess` ห้ามเข้าอยู่แล้ว)
6. เปิด `https://your-domain.com/api/health` ควรได้ JSON `ok: true`

Webhook / OAuth ที่ต้องลงทะเบียน:

| บริการ | URL |
|---|---|
| LINE Messaging webhook | `https://your-domain.com/webhooks/line` |
| Discord Interactions | `https://your-domain.com/webhooks/discord` |
| LINE Login callback | `https://your-domain.com/auth/line/callback` |

โหมด PHP ใช้ HTTP webhook ไม่ได้รัน Discord Gateway ค้างเครื่อง ถ้าต้องการ Gateway ให้รัน Node Server แทน

ข้อมูลบอทอยู่ที่ `hosting/private/db.json` (ถูก gitignore) จะถูกสร้างเมื่อมีการซิงค์ครั้งแรก

---

## 7. รันโหมด Production บนเครื่องด้วย Node

```bash
cp .env.example .env
# กรอกโทเคน และตั้ง IS_DEMO=false
# แก้ .env.production ให้ WEB_APP_URL / OAUTH_PUBLIC_URL ตรงกับที่เปิดจริง

npm run build
npm run preview          # เสิร์ฟไฟล์เว็บ
npm run dev:server:prod  # บอท + OAuth + webhook
```

สำหรับของจริง ควรมี process manager (เช่น systemd หรือ PM2) รัน `tsx server/index.ts` หรือไฟล์ที่ build แล้ว และเสิร์ฟ `dist/` ด้วย nginx/caddy

ข้อมูลบอทฝั่ง Node อยู่ที่ `server/data/` (ถูก gitignore)

---

## 8. โครงสร้างโปรเจกต์

```
src/                     หน้าเว็บ React + Tailwind
server/                  Bot Server Node (Express): webhook, OAuth, Discord Gateway
hosting/                 PHP API / webhook / OAuth สำหรับ shared hosting
google-apps-script/      Code.gs สำหรับ Google Sheets
docs/                    คู่มือนี้
.env.example             เทมเพลตความลับ
.env.demo                URL โหมด Demo
.env.production          URL โหมด Production
```

---

## 9. ความปลอดภัยก่อนแชร์หรือขึ้นของจริง

- อย่า commit `.env`, `hosting/private/secrets.php`, `hosting/private/db.json`, `server/data/`
- เปลี่ยน `SUPER_ADMIN_PIN` จากค่าที่ใช้ตอนพัฒนา
- โหมด Production ควรปิดบัญชีตัวอย่าง (`VITE_SHOW_DEMO_ACCOUNTS=false`)
- Web App ของ Apps Script เปิดให้ Anyone เรียกได้ตามที่ระบบออกแบบมา อย่าใส่ข้อมูลลับในชีตถ้าชีตแชร์กว้าง
- Channel Access Token ของ LINE และ Bot Token ของ Discord ถ้าหลุดให้ revoke แล้วออกใหม่ทันที

---

## แก้ปัญหาเบื้องต้น

| อาการ | สิ่งที่ตรวจ |
|---|---|
| เข้าเว็บได้ แต่ล็อกอิน LINE ไม่กลับมา | Callback URL, `OAUTH_PUBLIC_URL`, `WEB_APP_URL` ต้องตรงกับโดเมนจริง |
| LINE ไม่ตอบ | Webhook URL, Channel Secret, ปิดโหมด Auto-reply ที่ทับบอท |
| Discord slash ไม่ขึ้น | ใส่ `DISCORD_GUILD_ID` แล้วรีสตาร์ท Bot Server หรือรอ global command ประมาณ 1 ชม. |
| `/webhooks/discord` โชว์ invalid signature | Public Key ผิด หรือโฮสต์แก้ request body ก่อนตรวจลายเซ็น |
| ปุ่ม Super Admin ขึ้นว่า PIN ไม่ถูก | `SUPER_ADMIN_PIN` / `adminPin` ว่างหรือคนละค่ากับที่พิมพ์ |
| Sheets ทดสอบไม่ผ่าน | URL ต้องเป็น `https://script.google.com/macros/s/.../exec` และ Deploy เป็น Anyone |
| ไม่เห็นเมนู CoopTimeSheet ในชีต | วาง `Code.gs` ชุดล่าสุดแล้วรีเฟรชหน้าชีต การอัปเว็บไม่ได้อัปสคริปต์บน Google |
| AppSheet เริ่มคิดเงิน | อย่ากด Deploy ใช้ช่วงทดสอบ (สูงสุด 10 คน) หรือเปิด Personal use only (3 คน) |
| `npm run dev` มีข้อมูลเก่าค้าง | ล้าง localStorage ของเบราว์เซอร์คีย์ `internship_timesheet_system_v1` |
| ขึ้น PHP แล้ว `/api/health` 404 | ยังไม่คัดลอก `hosting/.htaccess` หรือ `mod_rewrite` ปิดอยู่ |
