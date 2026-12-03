import './loadEnv';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { APP_ENV } from './loadEnv';
import type { ActiveShift, StudentProfile, TimeEntry } from '../src/types';
import { loadServerDb, saveServerDb, ServerDatabase } from './db';
import { startDiscordGatewayBot } from './discordBot';
import { collectPortalNotices, notifyDiscord } from './discordNotify';
import { lineRecipients, pushLine } from './lineNotify';
import {
  processChannelCommand,
  pushStudentToSheetsFromServer,
  verifyDiscordSignature,
  verifyLineSignature,
} from './handlers';
import { oauthProviderStatus, registerOauthRoutes } from './oauth';

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || 3001);

let db: ServerDatabase = loadServerDb();

app.use(cors());

// Preserve rawBody for LINE HMAC-SHA256 & Discord Ed25519 signature verification
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

function mergeRecords<T extends { id: string; updatedAt?: string }>(
  existing: T[],
  incoming: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
    } else if (
      item.updatedAt &&
      prev.updatedAt &&
      item.updatedAt > prev.updatedAt
    ) {
      map.set(item.id, item);
    } else if (!prev.updatedAt) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    env: APP_ENV,
    channels: {
      web: true,
      line: Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN),
      discord: Boolean(process.env.DISCORD_BOT_TOKEN || process.env.DISCORD_PUBLIC_KEY),
    },
    auth: oauthProviderStatus(),
    sheetsConfigured: Boolean(db.sheetsWebAppUrl),
    studentsCount: db.students.length,
    entriesCount: db.entries.length,
  });
});

app.post('/api/admin-pin', (req, res) => {
  const pin = String((req.body as { pin?: unknown } | undefined)?.pin ?? '').trim();
  const expected = (process.env.SUPER_ADMIN_PIN || '').trim();
  const pinBuffer = Buffer.from(pin);
  const expectedBuffer = Buffer.from(expected);
  const matches =
    expected.length > 0 &&
    pinBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(pinBuffer, expectedBuffer);
  if (!matches) {
    res.status(401).json({ ok: false, error: 'PIN ไม่ถูกต้อง' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/state', (_req, res) => {
  res.json({
    ok: true,
    students: db.students,
    entries: db.entries,
    activeShifts: db.activeShifts,
    sheetsWebAppUrl: db.sheetsWebAppUrl,
  });
});

app.post('/api/sync-from-portal', (req, res) => {
  const body = req.body as {
    students?: StudentProfile[];
    entries?: TimeEntry[];
    activeShifts?: Record<string, ActiveShift>;
    sheetsWebAppUrl?: string;
    removedStudentIds?: string[];
    accounts?: { id: string; role?: string; displayName?: string; company?: string; lineUserId?: string }[];
  };
  const portalChanges = collectPortalNotices(db, body);

  if (Array.isArray(body.removedStudentIds) && body.removedStudentIds.length > 0) {
    const removed = new Set(body.removedStudentIds);
    db.students = db.students.filter((student) => !removed.has(student.id));
    db.entries = db.entries.filter((entry) => !removed.has(entry.studentId));
    for (const studentId of removed) {
      delete db.activeShifts[studentId];
    }
  }

  if (Array.isArray(body.students)) {
    const stuMap = new Map<string, StudentProfile>();
    for (const s of db.students) stuMap.set(s.id, s);
    for (const s of body.students) {
      const prev = stuMap.get(s.id);
      stuMap.set(s.id, {
        ...prev,
        ...s,
        lineUserId: prev?.lineUserId || s.lineUserId,
        discordUserId: prev?.discordUserId || s.discordUserId,
      });
    }
    db.students = Array.from(stuMap.values());
  }

  if (Array.isArray(body.entries)) {
    db.entries = mergeRecords(db.entries, body.entries);
  }

  if (body.activeShifts) {
    db.activeShifts = { ...db.activeShifts, ...body.activeShifts };
  }

  if (typeof body.sheetsWebAppUrl === 'string' && body.sheetsWebAppUrl.trim()) {
    db.sheetsWebAppUrl = body.sheetsWebAppUrl.trim();
  }

  if (Array.isArray(body.accounts)) {
    const hadAccounts = Array.isArray(db.accounts);
    const existing = new Map((db.accounts ?? []).map((account) => [account.id, account]));
    for (const account of body.accounts) {
      if (!account?.id || !account.displayName) continue;
      const previous = existing.get(account.id);
      existing.set(account.id, {
        id: account.id,
        role: account.role || 'student',
        displayName: account.displayName,
        company: account.company || '',
        lineUserId: previous?.lineUserId || account.lineUserId,
      });
    }
    db.accounts = Array.from(existing.values());
    if (!hadAccounts) {
      portalChanges.notices = portalChanges.notices.filter((notice) => !notice.startsWith('🆕 พี่เลี้ยงใหม่'));
    }
  }

  saveServerDb(db);
  portalChanges.notices.forEach((notice, index) => {
    void notifyDiscord(notice);
    void pushLine(
      lineRecipients({
        students: db.students,
        accounts: db.accounts,
        mentorLineIds: db.mentorLineIds,
        studentId: portalChanges.lineStudentIds[index],
      }),
      notice
    );
  });
  for (const studentId of portalChanges.sheetStudentIds) {
    void pushStudentToSheetsFromServer(db, studentId);
  }
  res.json({
    ok: true,
    students: db.students,
    entries: db.entries,
    activeShifts: db.activeShifts,
    sheetsWebAppUrl: db.sheetsWebAppUrl,
  });
});

app.post('/api/channel-command', async (req, res) => {
  const { channel, platformUserId, text } = req.body as {
    channel?: 'line' | 'discord';
    platformUserId?: string;
    text?: string;
  };
  if (!channel || !platformUserId || !text) {
    res.status(400).json({ ok: false, error: 'Missing channel, platformUserId, or text' });
    return;
  }

  const result = processChannelCommand(db, {
    channel,
    platformUserId,
    rawText: text,
  });

  if (result.mutated) {
    saveServerDb(db);
    if (result.studentId) {
      await pushStudentToSheetsFromServer(db, result.studentId);
    }
    void notifyDiscord(result.replyText);
    void pushLine(
      lineRecipients({
        students: db.students,
        accounts: db.accounts,
        mentorLineIds: db.mentorLineIds,
        studentId: result.studentId,
        exceptLineUserId: channel === 'line' ? platformUserId : undefined,
      }),
      result.replyText
    );
  }

  res.json({
    ...result,
    entries: db.entries,
    activeShifts: db.activeShifts,
    students: db.students,
  });
});

// LINE Official Account Messaging API Webhook
app.post('/webhooks/line', async (req, res) => {
  const channelSecret = process.env.LINE_CHANNEL_SECRET || '';
  const accessToken = process.env.LINE_CHANNEL_ACCESS_TOKEN || '';
  const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody || '';

  if (channelSecret) {
    const signature = req.header('x-line-signature');
    if (!verifyLineSignature(rawBody, channelSecret, signature)) {
      res.status(401).json({ ok: false, error: 'Invalid LINE signature' });
      return;
    }
  }

  const events = Array.isArray(req.body?.events) ? req.body.events : [];
  const replies: string[] = [];

  for (const ev of events) {
    if (ev.type !== 'message' || ev.message?.type !== 'text') continue;
    const userId: string = ev.source?.userId || 'LINE_UNKNOWN';
    const text: string = ev.message.text || '';

    const result = processChannelCommand(db, {
      channel: 'line',
      platformUserId: userId,
      rawText: text,
    });

    if (result.mutated) {
      saveServerDb(db);
      if (result.studentId) {
        void pushStudentToSheetsFromServer(db, result.studentId);
      }
      void notifyDiscord(result.replyText);
      void pushLine(
        lineRecipients({
          students: db.students,
          accounts: db.accounts,
          mentorLineIds: db.mentorLineIds,
          studentId: result.studentId,
          exceptLineUserId: userId,
        }),
        result.replyText
      );
    }

    replies.push(result.replyText);

    if (accessToken && ev.replyToken) {
      await fetch('https://api.line.me/v2/bot/message/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          replyToken: ev.replyToken,
          messages: [{ type: 'text', text: result.replyText }],
        }),
      });
    }
  }

  res.json({ ok: true, replies });
});

// Discord HTTP Interactions Endpoint (optional alternative to Gateway Bot)
app.post('/webhooks/discord', async (req, res) => {
  const publicKey = process.env.DISCORD_PUBLIC_KEY || '';
  const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody || '';

  if (publicKey) {
    const sig = req.header('x-signature-ed25519');
    const ts = req.header('x-signature-timestamp');
    if (!verifyDiscordSignature(rawBody, publicKey, sig, ts)) {
      res.status(401).send('Invalid request signature');
      return;
    }
  }

  const interaction = req.body;
  // Type 1: PING
  if (interaction?.type === 1) {
    res.json({ type: 1 });
    return;
  }

  // Type 2: APPLICATION_COMMAND
  if (interaction?.type === 2) {
    const name: string = interaction.data?.name || '';
    const options: Array<{ name: string; value: string | number }> =
      interaction.data?.options || [];
    const getOpt = (key: string) => options.find((o) => o.name === key)?.value;

    let commandText = 'ช่วยเหลือ';
    if (name === 'link') {
      commandText = `ผูกบัญชี ${getOpt('student_code') || ''}`;
    } else if (name === 'checkin') {
      commandText = 'เข้างาน';
    } else if (name === 'checkout') {
      const act = getOpt('activities') || 'ปฏิบัติงานฝึกงาน';
      const lunch = getOpt('lunch');
      commandText = lunch !== undefined ? `ออกงาน ${lunch} ${act}` : `ออกงาน ${act}`;
    } else if (name === 'log') {
      const range = getOpt('time_range') || '';
      const act = getOpt('activities') || 'ปฏิบัติงานฝึกงาน';
      const lunch = getOpt('lunch');
      commandText =
        lunch !== undefined
          ? `ลงเวลา ${range} ${lunch} ${act}`
          : `ลงเวลา ${range} ${act}`;
    } else if (name === 'status') {
      commandText = 'สรุป';
    }

    const userId =
      interaction.member?.user?.id || interaction.user?.id || 'DISCORD_UNKNOWN';

    const result = processChannelCommand(db, {
      channel: 'discord',
      platformUserId: userId,
      rawText: commandText,
    });

    if (result.mutated) {
      saveServerDb(db);
      if (result.studentId) {
        void pushStudentToSheetsFromServer(db, result.studentId);
      }
      void notifyDiscord(result.replyText);
      void pushLine(
        lineRecipients({
          students: db.students,
          accounts: db.accounts,
          mentorLineIds: db.mentorLineIds,
          studentId: result.studentId,
        }),
        result.replyText
      );
    }

    res.json({
      type: 4,
      data: {
        content: result.replyText,
        flags: 64,
      },
    });
    return;
  }

  res.status(400).json({ ok: false, error: 'Unsupported interaction type' });
});

registerOauthRoutes(app);

app.listen(PORT, () => {
  console.log(`[Bot Server] Listening on http://127.0.0.1:${PORT}`);
  void startDiscordGatewayBot(
    () => db,
    (next) => {
      db = next;
    }
  );
});
