import { TimeChannel } from '../types';

export function getChannelLabel(channel?: TimeChannel): string {
  switch (channel) {
    case 'line':
      return 'LINE OA';
    case 'discord':
      return 'Discord';
    case 'web':
    default:
      return 'Web Portal';
  }
}

export type ParsedChatCommand =
  | { type: 'link'; studentCode: string }
  | { type: 'mentor' }
  | { type: 'checkin'; time?: string }
  | { type: 'checkout'; lunchHours: number; activities: string; time?: string }
  | {
      type: 'log';
      checkIn: string;
      checkOut: string;
      lunchHours: number;
      activities: string;
    }
  | { type: 'status' }
  | { type: 'help' }
  | { type: 'unknown'; raw: string };

export function parseChatTimeCommand(
  rawText: string,
  defaultLunchHours: number = 1
): ParsedChatCommand {
  const text = rawText.trim();
  if (!text) return { type: 'help' };

  const normalizedLower = text.toLowerCase();

  // Help
  if (/^(help|ช่วยเหลือ|\?|คำสั่ง)$/i.test(text)) {
    return { type: 'help' };
  }

  // Status / Summary
  if (/^(status|สรุป|ยอดชั่วโมง|progress)$/i.test(text)) {
    return { type: 'status' };
  }

  if (/^(?:ผูกพี่เลี้ยง|mentor)$/i.test(text)) {
    return { type: 'mentor' };
  }

  // Link account: ผูกบัญชี 65011024 | link 65011024
  const linkMatch = /^(?:ผูกบัญชี|link)\s+(\S+)/i.exec(text);
  if (linkMatch) {
    return { type: 'link', studentCode: linkMatch[1].trim() };
  }

  // Check in: เข้างาน | เข้างาน 08:30 | checkin | checkin 08:30
  const inMatch = /^(?:เข้างาน|checkin|in)(?:\s+(\d{1,2}:\d{2}))?$/i.exec(text);
  if (inMatch) {
    return { type: 'checkin', time: inMatch[1] };
  }

  // Check out: ออกงาน [พักชม.] <งาน> | checkout [lunch] <activities>
  const outPrefix = /^(?:ออกงาน|checkout|out)(?:\s+([\s\S]+))?$/i.exec(text);
  if (outPrefix) {
    const rest = (outPrefix[1] || '').trim();
    if (!rest) {
      return {
        type: 'checkout',
        lunchHours: defaultLunchHours,
        activities: 'ปฏิบัติงานฝึกงานประจำวัน',
      };
    }
    const tokens = rest.split(/\s+/);
    let lunchHours = defaultLunchHours;
    let activityStartIndex = 0;

    if (tokens.length >= 2 && /^\d+(?:\.\d+)?$/.test(tokens[0])) {
      const parsedLunch = Number(tokens[0]);
      if (parsedLunch >= 0 && parsedLunch <= 8) {
        lunchHours = parsedLunch;
        activityStartIndex = 1;
      }
    }

    const activities =
      tokens.slice(activityStartIndex).join(' ').trim() ||
      'ปฏิบัติงานฝึกงานประจำวัน';
    return { type: 'checkout', lunchHours, activities };
  }

  // Manual log: ลงเวลา 08:30-17:30 [1] <งาน> | log 08:30-17:30 [1] <งาน>
  const logMatch =
    /^(?:ลงเวลา|log)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})(?:\s+([\s\S]+))?$/i.exec(
      text
    );
  if (logMatch) {
    const checkIn = logMatch[1].padStart(5, '0');
    const checkOut = logMatch[2].padStart(5, '0');
    const rest = (logMatch[3] || '').trim();
    const tokens = rest ? rest.split(/\s+/) : [];
    let lunchHours = defaultLunchHours;
    let activityStartIndex = 0;

    if (tokens.length >= 2 && /^\d+(?:\.\d+)?$/.test(tokens[0])) {
      const parsedLunch = Number(tokens[0]);
      if (parsedLunch >= 0 && parsedLunch <= 8) {
        lunchHours = parsedLunch;
        activityStartIndex = 1;
      }
    }

    const activities =
      tokens.slice(activityStartIndex).join(' ').trim() ||
      'ปฏิบัติงานฝึกงานประจำวัน';
    return {
      type: 'log',
      checkIn,
      checkOut,
      lunchHours,
      activities,
    };
  }

  if (normalizedLower === 'ping') {
    return { type: 'status' };
  }

  return { type: 'unknown', raw: text };
}

export const CHAT_COMMAND_HELP_TEXT = [
  '📌 คำสั่งลงเวลาฝึกงาน (LINE OA / Discord):',
  '• ผูกบัญชี <รหัสนักศึกษา> — เชื่อมบัญชีกับรหัสนักศึกษา',
  '• ผูกพี่เลี้ยง — ให้พี่เลี้ยงรับการแจ้งเตือนทาง LINE',
  '• เข้างาน — ลงเวลาเข้างานทันที (เช่น เข้างาน 08:30)',
  '• ออกงาน [พักชม.] <รายละเอียดงาน> — ลงเวลาออกงาน (เช่น ออกงาน 1 พัฒนา API)',
  '• ลงเวลา <เข้า>-<ออก> [พักชม.] <งาน> — บันทึกย้อนหลัง (เช่น ลงเวลา 08:30-17:30 1 ทดสอบระบบ)',
  '• สรุป — ดูยอดชั่วโมงฝึกงานสะสมและความคืบหน้า',
].join('\n');
