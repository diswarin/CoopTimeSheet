import { StudentSummary, TimeEntry } from '../types';

export function parseTimeToMinutes(timeStr: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function calculateWorkHours(
  checkIn: string,
  checkOut: string,
  lunchHours: number
): number {
  const start = parseTimeToMinutes(checkIn);
  const end = parseTimeToMinutes(checkOut);
  if (start === null || end === null || end <= start) {
    return 0;
  }
  const safeLunch = Number.isFinite(lunchHours) && lunchHours >= 0 ? lunchHours : 0;
  const rawHours = (end - start) / 60 - safeLunch;
  if (rawHours <= 0) return 0;
  return Math.round(rawHours * 100) / 100;
}

export function validateTimeEntry(
  date: string,
  checkIn: string,
  checkOut: string,
  lunchHours: number,
  activities: string
): string | null {
  if (!date.trim()) {
    return 'กรุณาเลือกวันที่';
  }
  const start = parseTimeToMinutes(checkIn);
  const end = parseTimeToMinutes(checkOut);
  if (start === null) {
    return 'กรุณาระบุเวลาเข้างานให้ถูกต้อง (เช่น 08:30)';
  }
  if (end === null) {
    return 'กรุณาระบุเวลาเลิกงานให้ถูกต้อง (เช่น 17:30)';
  }
  if (end <= start) {
    return 'เวลาเลิกงานต้องมากกว่าเวลาเข้างาน';
  }
  if (!Number.isFinite(lunchHours) || lunchHours < 0 || lunchHours > 8) {
    return 'เวลาพักเที่ยงต้องอยู่ระหว่าง 0 ถึง 8 ชั่วโมง';
  }
  const net = calculateWorkHours(checkIn, checkOut, lunchHours);
  if (net <= 0) {
    return 'ชั่วโมงทำงานสุทธิต้องมากกว่า 0 ชั่วโมง';
  }
  if (!activities.trim()) {
    return 'กรุณากรอกงานที่ปฏิบัติ / รายละเอียดกิจกรรม';
  }
  return null;
}

export function formatHoursNumber(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function formatHoursThai(hours: number): string {
  const totalMinutes = Math.round(Math.max(0, hours) * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (m === 0) return `${h} ชม.`;
  return `${h} ชม. ${m} นาที`;
}

export function formatThaiDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getTodayLocalDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalTime(now: Date = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function computeStudentSummary(
  entries: TimeEntry[],
  targetHours: number
): StudentSummary {
  let totalHours = 0;
  let approvedHours = 0;
  let pendingHours = 0;
  let approvedCount = 0;
  let pendingCount = 0;
  let revisionCount = 0;
  const uniqueDates = new Set<string>();

  for (const entry of entries) {
    if (!entry.checkOut) continue;
    const hrs = Number(entry.totalHours) || 0;
    totalHours += hrs;
    if (hrs > 0 && entry.date) {
      uniqueDates.add(entry.date);
    }
    if (entry.status === 'approved') {
      approvedHours += hrs;
      approvedCount += 1;
    } else if (entry.status === 'revision') {
      revisionCount += 1;
    } else {
      pendingHours += hrs;
      pendingCount += 1;
    }
  }

  totalHours = Math.round(totalHours * 100) / 100;
  approvedHours = Math.round(approvedHours * 100) / 100;
  pendingHours = Math.round(pendingHours * 100) / 100;

  const safeTarget = targetHours > 0 ? targetHours : 240;
  const rawProgressPercent = Math.round((totalHours / safeTarget) * 1000) / 10;
  const progressPercent = Math.min(100, rawProgressPercent);
  const remainingHours = Math.max(0, Math.round((safeTarget - totalHours) * 100) / 100);

  return {
    totalHours,
    approvedHours,
    pendingHours,
    workingDays: uniqueDates.size,
    progressPercent,
    rawProgressPercent,
    remainingHours,
    approvedCount,
    pendingCount,
    revisionCount,
  };
}
