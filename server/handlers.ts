import crypto from 'node:crypto';
import type { StudentProfile, TimeChannel, TimeEntry } from '../src/types';
import {
  CHAT_COMMAND_HELP_TEXT,
  getChannelLabel,
  parseChatTimeCommand,
} from '../src/utils/channels';
import {
  calculateWorkHours,
  computeStudentSummary,
  formatHoursNumber,
  getCurrentLocalTime,
  getTodayLocalDate,
  validateTimeEntry,
} from '../src/utils/time';
import type { ServerDatabase } from './db';

export interface ChannelCommandInput {
  channel: Extract<TimeChannel, 'line' | 'discord'>;
  platformUserId: string;
  rawText: string;
  now?: Date;
}

export interface ChannelCommandOutput {
  ok: boolean;
  replyText: string;
  mutated: boolean;
  studentId?: string;
  createdEntry?: TimeEntry;
}

export function verifyLineSignature(
  rawBody: Buffer | string,
  channelSecret: string,
  signatureHeader?: string
): boolean {
  if (!channelSecret || !signatureHeader) return false;
  const expected = crypto
    .createHmac('sha256', channelSecret)
    .update(rawBody)
    .digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyDiscordSignature(
  rawBody: Buffer | string,
  publicKeyHex: string,
  signatureHex?: string,
  timestamp?: string
): boolean {
  if (!publicKeyHex || !signatureHex || !timestamp) return false;
  try {
    // Wrap raw 32-byte Ed25519 public key into SPKI DER format (RFC 8410)
    const spkiPrefix = Buffer.from('302a300506032b6570032100', 'hex');
    const pubKeyDer = Buffer.concat([
      spkiPrefix,
      Buffer.from(publicKeyHex, 'hex'),
    ]);
    const keyObject = crypto.createPublicKey({
      key: pubKeyDer,
      format: 'der',
      type: 'spki',
    });
    const message = Buffer.concat([
      Buffer.from(timestamp, 'utf8'),
      typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf8') : rawBody,
    ]);
    return crypto.verify(null, message, keyObject, Buffer.from(signatureHex, 'hex'));
  } catch {
    return false;
  }
}

export function findStudentByPlatformUser(
  students: StudentProfile[],
  channel: 'line' | 'discord',
  platformUserId: string
): StudentProfile | undefined {
  return students.find((s) =>
    channel === 'line'
      ? s.lineUserId === platformUserId
      : s.discordUserId === platformUserId
  );
}

export function processChannelCommand(
  db: ServerDatabase,
  input: ChannelCommandInput
): ChannelCommandOutput {
  const now = input.now ?? new Date();
  const channelLabel = getChannelLabel(input.channel);
  const parsed = parseChatTimeCommand(input.rawText, 1);

  if (parsed.type === 'help') {
    return { ok: true, replyText: CHAT_COMMAND_HELP_TEXT, mutated: false };
  }

  if (parsed.type === 'mentor') {
    if (input.channel !== 'line') {
      return {
        ok: false,
        mutated: false,
        replyText: 'คำสั่งผูกพี่เลี้ยงใช้ใน LINE Official Account',
      };
    }
    const ids = new Set(db.mentorLineIds ?? []);
    ids.add(input.platformUserId);
    db.mentorLineIds = [...ids];
    const account = (db.accounts ?? []).find(
      (item) =>
        (item.role === 'supervisor' || item.role === 'superadmin') && !item.lineUserId
    );
    if (account) account.lineUserId = input.platformUserId;
    return {
      ok: true,
      mutated: true,
      replyText:
        '✅ ผูกพี่เลี้ยงแล้ว\nจะได้รับการแจ้งเตือนเมื่อนักศึกษาเข้างาน ออกงาน สมัครใหม่ หรือมีการลงนาม',
    };
  }

  if (parsed.type === 'link') {
    const student = db.students.find(
      (s) => s.studentCode.toLowerCase() === parsed.studentCode.toLowerCase()
    );
    if (!student) {
      return {
        ok: false,
        mutated: false,
        replyText: `❌ ไม่พบรหัสนักศึกษา "${parsed.studentCode}" ในระบบ กรุณาตรวจสอบหรือลงทะเบียนบน Web Portal ก่อน`,
      };
    }
    if (input.channel === 'line') {
      student.lineUserId = input.platformUserId;
    } else {
      student.discordUserId = input.platformUserId;
    }
    return {
      ok: true,
      mutated: true,
      studentId: student.id,
      replyText: `✅ ผูกบัญชี ${channelLabel} กับ ${student.fullName} (รหัส ${student.studentCode}) เรียบร้อยแล้ว\nพิมพ์ "เข้างาน" เพื่อเริ่มลงเวลาได้เลยครับ`,
    };
  }

  const student = findStudentByPlatformUser(
    db.students,
    input.channel,
    input.platformUserId
  );

  if (!student) {
    return {
      ok: false,
      mutated: false,
      replyText: `👋 บัญชี ${channelLabel} นี้ยังไม่ได้เชื่อม\nนักศึกษาพิมพ์: ผูกบัญชี <รหัสนักศึกษา>\nพี่เลี้ยงพิมพ์: ผูกพี่เลี้ยง`,
    };
  }

  const today = getTodayLocalDate(now);
  const currentHHmm = getCurrentLocalTime(now);

  if (parsed.type === 'checkin') {
    const checkInTime = parsed.time ? parsed.time.padStart(5, '0') : currentHHmm;
    const existing = db.activeShifts[student.id];
    if (existing) {
      return {
        ok: false,
        mutated: false,
        studentId: student.id,
        replyText: `⏱️ คุณได้ลงเวลาเข้างานไว้แล้วเมื่อ ${existing.checkIn} น. (${getChannelLabel(existing.channel)})\nพิมพ์ "ออกงาน <รายละเอียดงาน>" เพื่อลงเวลาออก`,
      };
    }

    const nowIso = now.toISOString();
    const entryId = `ent-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.entries.push({
      id: entryId,
      studentId: student.id,
      date: today,
      checkIn: checkInTime,
      checkOut: '',
      lunchHours: student.defaultLunchHours ?? 1,
      totalHours: 0,
      activities: 'เข้างานแล้ว',
      channel: input.channel,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    db.activeShifts[student.id] = {
      studentId: student.id,
      date: today,
      checkIn: checkInTime,
      channel: input.channel,
      startedAtIso: nowIso,
      entryId,
    };

    return {
      ok: true,
      mutated: true,
      studentId: student.id,
      replyText: `🟢 ลงเวลาเข้างานผ่าน ${channelLabel} สำเร็จ!\n👤 ${student.fullName} (${student.studentCode})\n📅 วันที่: ${today}\n🕒 เวลาเข้า: ${checkInTime} น.`,
    };
  }

  if (parsed.type === 'checkout') {
    const shift = db.activeShifts[student.id];
    if (!shift) {
      return {
        ok: false,
        mutated: false,
        studentId: student.id,
        replyText: `⚠️ ยังไม่มีการลงเวลาเข้างาน\nพิมพ์ "เข้างาน" เพื่อเริ่มกะ หรือ "ลงเวลา 08:30-17:30 1 รายละเอียดงาน" เพื่อบันทึกย้อนหลัง`,
      };
    }

    const checkOutTime = parsed.time ? parsed.time.padStart(5, '0') : currentHHmm;
    const lunch =
      parsed.lunchHours >= 0 ? parsed.lunchHours : student.defaultLunchHours;
    const netHours = calculateWorkHours(shift.checkIn, checkOutTime, lunch);
    const nowIso = now.toISOString();

    const entry: TimeEntry = {
      id: shift.entryId || `ent-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId: student.id,
      date: shift.date,
      checkIn: shift.checkIn,
      checkOut: checkOutTime,
      lunchHours: lunch,
      totalHours: netHours,
      activities: parsed.activities,
      channel: input.channel,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const existingIndex = db.entries.findIndex((item) => item.id === entry.id);
    if (existingIndex >= 0) {
      entry.createdAt = db.entries[existingIndex].createdAt;
      db.entries[existingIndex] = entry;
    } else {
      db.entries.push(entry);
    }
    delete db.activeShifts[student.id];

    const summary = computeStudentSummary(
      db.entries.filter((e) => e.studentId === student.id),
      student.targetHours
    );

    return {
      ok: true,
      mutated: true,
      studentId: student.id,
      createdEntry: entry,
      replyText: [
        `🟡 ลงเวลาออกงานผ่าน ${channelLabel} สำเร็จ!`,
        `👤 ${student.fullName}`,
        `🕒 เวลา: ${shift.checkIn} - ${checkOutTime} น. (พัก ${formatHoursNumber(lunch)} ชม.)`,
        `⏱️ ชั่วโมงวันนี้: ${formatHoursNumber(netHours)} ชม.`,
        `📝 งาน: ${parsed.activities}`,
        `📊 สะสมรวม: ${formatHoursNumber(summary.totalHours)} / ${student.targetHours} ชม. (${summary.rawProgressPercent.toFixed(1)}%)`,
      ].join('\n'),
    };
  }

  if (parsed.type === 'log') {
    const err = validateTimeEntry(
      today,
      parsed.checkIn,
      parsed.checkOut,
      parsed.lunchHours,
      parsed.activities
    );
    if (err) {
      return {
        ok: false,
        mutated: false,
        studentId: student.id,
        replyText: `❌ ${err}`,
      };
    }

    const totalHours = calculateWorkHours(
      parsed.checkIn,
      parsed.checkOut,
      parsed.lunchHours
    );
    const nowIso = now.toISOString();
    const entry: TimeEntry = {
      id: `ent-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      studentId: student.id,
      date: today,
      checkIn: parsed.checkIn,
      checkOut: parsed.checkOut,
      lunchHours: parsed.lunchHours,
      totalHours,
      activities: parsed.activities,
      channel: input.channel,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.entries.push(entry);
    const summary = computeStudentSummary(
      db.entries.filter((e) => e.studentId === student.id),
      student.targetHours
    );

    return {
      ok: true,
      mutated: true,
      studentId: student.id,
      createdEntry: entry,
      replyText: [
        `✅ บันทึกเวลาผ่าน ${channelLabel} สำเร็จ!`,
        `📅 วันที่: ${today} (${parsed.checkIn} - ${parsed.checkOut} น.)`,
        `⏱️ สุทธิ: ${formatHoursNumber(totalHours)} ชม. | พัก ${formatHoursNumber(parsed.lunchHours)} ชม.`,
        `📝 งาน: ${parsed.activities}`,
        `📊 สะสมรวม: ${formatHoursNumber(summary.totalHours)} / ${student.targetHours} ชม. (${summary.rawProgressPercent.toFixed(1)}%)`,
      ].join('\n'),
    };
  }

  if (parsed.type === 'status') {
    const studentEntries = db.entries.filter((e) => e.studentId === student.id);
    const summary = computeStudentSummary(studentEntries, student.targetHours);
    const active = db.activeShifts[student.id];

    return {
      ok: true,
      mutated: false,
      studentId: student.id,
      replyText: [
        `📊 สรุปการฝึกงาน (${student.fullName})`,
        `• ชั่วโมงสะสม: ${formatHoursNumber(summary.totalHours)} / ${student.targetHours} ชม. (${summary.rawProgressPercent.toFixed(1)}%)`,
        `• อนุมัติแล้ว: ${formatHoursNumber(summary.approvedHours)} ชม. | รอลงนาม: ${formatHoursNumber(summary.pendingHours)} ชม.`,
        `• จำนวนวันปฏิบัติงาน: ${summary.workingDays} วัน`,
        active
          ? `🟢 สถานะตอนนี้: กำลังปฏิบัติงาน (เข้า ${active.checkIn} น. ผ่าน ${getChannelLabel(active.channel)})`
          : '⚪ สถานะตอนนี้: ยังไม่ได้ลงเวลาเข้างาน',
      ].join('\n'),
    };
  }

  return {
    ok: false,
    mutated: false,
    studentId: student.id,
    replyText: `ไม่เข้าใจคำสั่ง "${input.rawText}"\n\n${CHAT_COMMAND_HELP_TEXT}`,
  };
}

export async function pushStudentToSheetsFromServer(
  db: ServerDatabase,
  studentId: string
): Promise<void> {
  if (!db.sheetsWebAppUrl) return;
  const student = db.students.find((s) => s.id === studentId);
  if (!student) return;
  const entries = db.entries.filter((e) => e.studentId === studentId);

  try {
    await fetch(db.sheetsWebAppUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'syncStudent',
        student,
        entries,
      }),
      redirect: 'follow',
    });
  } catch {
    // Non-blocking background sync
  }
}
