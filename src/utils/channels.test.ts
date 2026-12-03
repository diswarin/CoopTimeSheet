import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSeedDatabase } from '../../server/db';
import {
  processChannelCommand,
  verifyDiscordSignature,
  verifyLineSignature,
} from '../../server/handlers';
import { parseChatTimeCommand } from './channels';

describe('multi-channel command parser and server handlers', () => {
  it('parses Thai and English chat commands accurately', () => {
    expect(parseChatTimeCommand('ผูกพี่เลี้ยง')).toEqual({ type: 'mentor' });
    expect(parseChatTimeCommand('ผูกบัญชี 65011024')).toEqual({
      type: 'link',
      studentCode: '65011024',
    });
    expect(parseChatTimeCommand('เข้างาน 08:30')).toEqual({
      type: 'checkin',
      time: '08:30',
    });
    expect(parseChatTimeCommand('ออกงาน 0.5 พัฒนา Webhook')).toEqual({
      type: 'checkout',
      lunchHours: 0.5,
      activities: 'พัฒนา Webhook',
    });
    expect(parseChatTimeCommand('ลงเวลา 08:30-17:30 1 ออกแบบ UI')).toEqual({
      type: 'log',
      checkIn: '08:30',
      checkOut: '17:30',
      lunchHours: 1,
      activities: 'ออกแบบ UI',
    });
    expect(parseChatTimeCommand('สรุป')).toEqual({ type: 'status' });
  });

  it('handles full LINE OA link, check-in, check-out, and status flow', () => {
    const db = createSeedDatabase();

    // Link LINE user to student 65011089
    const linkRes = processChannelCommand(db, {
      channel: 'line',
      platformUserId: 'U_NEW_LINE_01',
      rawText: 'ผูกบัญชี 65011089',
    });
    expect(linkRes.ok).toBe(true);
    expect(linkRes.mutated).toBe(true);

    // Check in at 08:30
    const inRes = processChannelCommand(db, {
      channel: 'line',
      platformUserId: 'U_NEW_LINE_01',
      rawText: 'เข้างาน 08:30',
      now: new Date('2026-12-02T08:30:00'),
    });
    expect(inRes.ok).toBe(true);
    expect(db.activeShifts['stu-2']?.channel).toBe('line');
    expect(db.entries.some((entry) => entry.studentId === 'stu-2' && entry.checkIn === '08:30' && entry.checkOut === '')).toBe(true);

    // Check out at 17:30 with 1 hour lunch
    const outRes = processChannelCommand(db, {
      channel: 'line',
      platformUserId: 'U_NEW_LINE_01',
      rawText: 'ออกงาน 1 พัฒนาระบบ LINE OA',
      now: new Date('2026-12-02T17:30:00'),
    });
    expect(outRes.ok).toBe(true);
    expect(outRes.createdEntry?.channel).toBe('line');
    expect(outRes.createdEntry?.totalHours).toBe(8);
    expect(db.activeShifts['stu-2']).toBeUndefined();
    const sameDay = db.entries.filter(
      (entry) => entry.studentId === 'stu-2' && entry.checkIn === '08:30' && entry.date === '2026-12-02'
    );
    expect(sameDay).toHaveLength(1);
    expect(sameDay[0]?.checkOut).toBe('17:30');
  });

  it('lets a LINE mentor subscribe without a student code', () => {
    const db = createSeedDatabase();
    const res = processChannelCommand(db, {
      channel: 'line',
      platformUserId: 'U_MENTOR',
      rawText: 'ผูกพี่เลี้ยง',
    });
    expect(res.ok).toBe(true);
    expect(db.mentorLineIds).toContain('U_MENTOR');
  });

  it('handles Discord manual log command and records discord channel', () => {
    const db = createSeedDatabase();
    const res = processChannelCommand(db, {
      channel: 'discord',
      platformUserId: 'D_DEMO_65011024',
      rawText: 'ลงเวลา 09:00-18:00 1 ทดสอบบอท Discord',
      now: new Date('2026-12-02T18:05:00'),
    });
    expect(res.ok).toBe(true);
    expect(res.createdEntry?.channel).toBe('discord');
    expect(res.createdEntry?.totalHours).toBe(8);
  });

  it('verifies LINE HMAC-SHA256 and Discord Ed25519 signatures', () => {
    // LINE signature
    const secret = 'line_test_secret';
    const rawBody = JSON.stringify({ events: [] });
    const sig = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('base64');
    expect(verifyLineSignature(rawBody, secret, sig)).toBe(true);
    expect(verifyLineSignature(rawBody, secret, 'bad_sig')).toBe(false);

    // Discord Ed25519 signature
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    const spkiDer = publicKey.export({ format: 'der', type: 'spki' });
    const rawPubKeyHex = spkiDer.subarray(-32).toString('hex');
    const ts = '1700000000';
    const discordBody = '{"type":1}';
    const discordSig = crypto
      .sign(null, Buffer.from(ts + discordBody), privateKey)
      .toString('hex');
    expect(verifyDiscordSignature(discordBody, rawPubKeyHex, discordSig, ts)).toBe(
      true
    );
    expect(verifyDiscordSignature(discordBody, rawPubKeyHex, '00'.repeat(64), ts)).toBe(
      false
    );
  });
});
