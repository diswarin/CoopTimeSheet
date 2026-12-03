# ทางโฮสต์ (Web + PHP หรือ Node)

ทางนี้คือเว็บ CoopTimeSheet ที่ขึ้นบนโฮสต์ นักศึกษาและพี่เลี้ยงใช้หน้าเว็บ ลงเวลาผ่าน LINE หรือ Discord แล้วข้อมูลรวมที่เซิร์ฟเวอร์

ใช้ไฟล์เหล่านี้:

- `src/` หน้าเว็บ
- `hosting/` เมื่อขึ้น shared hosting ที่รัน PHP ได้
- `server/` เมื่อรัน Bot Server ด้วย Node บนเครื่องหรือ VPS
- `.env` และ `hosting/private/secrets.php` สำหรับโทเคน

ทาง AppSheet ไม่ใช้ไฟล์ PHP ถ้าต้องการแอปจาก Google Sheet โดยไม่เช่าโฮสต์ ไปที่ [APPSHEET.md](./APPSHEET.md)

วิธีใช้หน้าเว็บหลังติดตั้งอยู่ที่ [USAGE.md](./USAGE.md) ส่วนทางโฮสต์

---

## สิ่งที่ต้องมี

- Node.js 20 ขึ้นไป และ npm (ใช้ build หน้าเว็บ แม้โฮสต์จะเป็น PHP)
- บัญชี Google ถ้าจะซิงค์ Sheets
- LINE Official Account + Messaging API ถ้าจะใช้บอท LINE
- Discord Application ถ้าจะใช้บอท Discord
- โฮสต์จริง: เว็บโฮสติ้งที่รัน PHP ได้และเปิด `mod_rewrite` หรือเครื่องที่รัน Node ค้างไว้

รันโหมด Demo บนเครื่องได้โดยไม่ใส่โทเคน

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

```bash
curl http://127.0.0.1:3001/api/health
npm test
```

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

## 3. Google Sheets (ตัวเลือกของทางโฮสต์)

ชีตเป็นที่สำรองและรายงานของเว็บ ไม่ใช่แอปที่ผู้ใช้เปิด ทางแอปอยู่ที่ [APPSHEET.md](./APPSHEET.md)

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

เมื่อมี Web App URL แล้ว เว็บจะซิงค์ชีตเองทุกครั้งที่เข้างาน ออกงาน แก้ไขรายการ มีนักศึกษาใหม่ หรือพี่เลี้ยงลงนาม

การอัปโหลดเว็บขึ้นโฮสต์ไม่ได้อัปเดต Apps Script บน Google ถ้าแก้ `Code.gs` ต้องวางโค้ดใหม่ในชีตแล้ว Save เอง

PHP ส่งข้อมูลด้วย `hosting/private/bot.php` ฟังก์ชัน `bot_push_sheets` ไปที่ URL นั้น คำสั่งคือ `syncStudent` ฝั่ง Node ใช้ตัวแปร `GOOGLE_APPS_SCRIPT_URL`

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

เมื่อมีคนเข้างาน ออกงาน บันทึกเวลา สมัครใหม่ ผูกบัญชี ลงนาม หรือถูกส่งกลับแก้ไข ระบบส่งข้อความหา LINE ของนักศึกษารายนั้น และพี่เลี้ยงที่ผูกไว้แล้ว

### LINE Login

1. สร้าง LINE Login channel (หรือใช้คู่กับ Messaging API ตามที่ LINE รองรับ)
2. ใส่ Callback URL:
   - เครื่องท้องถิ่น: `http://127.0.0.1:3001/auth/line/callback`
   - โฮสต์จริง: `https://your-domain.com/auth/line/callback`
3. ใส่ Channel ID/Secret ใน `LINE_LOGIN_*` หรือใช้ค่า Messaging API ก็ได้

`OAUTH_PUBLIC_URL` ต้องเป็น origin ที่ LINE เรียกกลับได้ และ `WEB_APP_URL` ต้องเป็น origin ของหน้าเว็บ

---

## 5. Discord

### ก. Gateway Bot (รัน Node ค้างไว้)

1. สร้าง Application ที่ [Discord Developer Portal](https://discord.com/developers/applications)
2. สร้าง Bot แล้วคัดลอก Token และ Application ID
3. ใส่ `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`
4. (แนะนำ) ใส่ `DISCORD_GUILD_ID` เพื่อลง Slash Command เฉพาะเซิร์ฟเวอร์นั้น
5. Invite บอทเข้าเซิร์ฟเวอร์ด้วยสิทธิ์ Slash Commands
6. รัน `npm run dev:server` — ระบบจะลงคำสั่ง `/link` `/checkin` `/checkout` `/log` `/status` ให้เอง

### ข. HTTP Interactions (โฮสต์ PHP ที่ไม่มีโปรเซสค้าง)

1. ใน Bot หน้า General Information คัดลอก Public Key ใส่ `DISCORD_PUBLIC_KEY`
2. ตั้ง Interactions Endpoint URL เป็น `https://your-domain.com/webhooks/discord`
3. Discord จะส่ง PING มาที่ endpoint นี้ ระบบตอบ type 1 ให้เอง

`DISCORD_CHANNEL_ID` คือห้องที่บอทโพสต์แจ้งเตือนเมื่อมีเข้างาน ออกงาน ผู้ใช้ใหม่ การผูกบัญชี การลงนาม หรือการส่งกลับแก้ไข บอทต้องมีสิทธิ์ส่งข้อความในห้องนั้น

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

4. คัดลอกเทมเพลตความลับบนเซิร์ฟเวอร์ แล้วกรอกค่า อย่า commit ไฟล์นี้:

```bash
cp hosting/private/secrets.example.php hosting/private/secrets.php
```

5. ตรวจว่า Apache เปิด `mod_rewrite` และ `private/` ถูกบล็อก (มี `.htaccess` ห้ามเข้าอยู่แล้ว)
6. เปิด `https://your-domain.com/api/health` ควรได้ JSON `ok: true`

| บริการ | URL |
|---|---|
| LINE Messaging webhook | `https://your-domain.com/webhooks/line` |
| Discord Interactions | `https://your-domain.com/webhooks/discord` |
| LINE Login callback | `https://your-domain.com/auth/line/callback` |

โหมด PHP ใช้ HTTP webhook ไม่ได้รัน Discord Gateway ค้างเครื่อง ถ้าต้องการ Gateway ให้รัน Node Server แทน

ข้อมูลบอทอยู่ที่ `hosting/private/db.json` (ถูก gitignore) จะถูกสร้างเมื่อมีการซิงค์ครั้งแรก

ไฟล์ PHP ที่เกี่ยวกับข้อมูล:

| ไฟล์ | หน้าที่ |
|---|---|
| `hosting/api/state.php` | ให้เว็บดึงรายชื่อและรายการเวลาร่วมกัน |
| `hosting/api/sync.php` | รับข้อมูลจากเว็บ แล้วเก็บและแจ้งเตือน |
| `hosting/api/admin-pin.php` | ตรวจ PIN ของ Super Admin |
| `hosting/private/bot.php` | คำสั่ง LINE/Discord และส่งต่อไป Google Sheets |
| `hosting/webhooks/line.php` | รับ webhook ของ LINE |
| `hosting/webhooks/discord.php` | รับ Interactions ของ Discord |
| `hosting/auth/` | LINE Login |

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

สำหรับของจริง ควรมี process manager (เช่น systemd หรือ PM2) รันเซิร์ฟเวอร์ และเสิร์ฟ `dist/` ด้วย nginx หรือ caddy

ข้อมูลบอทฝั่ง Node อยู่ที่ `server/data/` (ถูก gitignore)

---

## 8. ความปลอดภัยก่อนแชร์หรือขึ้นของจริง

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
| `npm run dev` มีข้อมูลเก่าค้าง | ล้าง localStorage ของเบราว์เซอร์คีย์ `internship_timesheet_system_v1` |
| ขึ้น PHP แล้ว `/api/health` 404 | ยังไม่คัดลอก `hosting/.htaccess` หรือ `mod_rewrite` ปิดอยู่ |
