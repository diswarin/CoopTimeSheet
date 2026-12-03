import { StudentProfile, TimeEntry } from '../types';

export interface SyncResult {
  ok: boolean;
  message?: string;
  error?: string;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
  sheetName?: string;
  syncedRows?: number;
  syncedStudents?: number;
  timestamp?: string;
}

export interface PullStudentResult {
  ok: boolean;
  error?: string;
  sheetName?: string;
  spreadsheetUrl?: string;
  profile?: {
    fullName: string;
    studentCodeMajor: string;
    company: string;
    supervisorName: string;
    targetHours: number;
  };
  entries?: Array<{
    order: number;
    date: string;
    checkIn: string;
    checkOut: string;
    lunchHours: number;
    totalHours: number;
    activities: string;
    channel?: 'web' | 'line' | 'discord';
    approvalText: string;
  }>;
}

function normalizeUrl(url: string): string {
  return url.trim();
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = normalizeUrl(url);
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(\?.*)?$/i.test(trimmed);
}

export async function pingGoogleSheets(webAppUrl: string): Promise<SyncResult> {
  const url = normalizeUrl(webAppUrl);
  if (!url) {
    return { ok: false, error: 'กรุณากรอก Google Apps Script Web App URL' };
  }
  try {
    const separator = url.includes('?') ? '&' : '?';
    const response = await fetch(`${url}${separator}action=ping`, {
      method: 'GET',
      redirect: 'follow',
    });
    const data = (await response.json()) as SyncResult;
    return data;
  } catch (err) {
    return {
      ok: false,
      error: `ไม่สามารถเชื่อมต่อได้: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function syncStudentToGoogleSheets(
  webAppUrl: string,
  student: StudentProfile,
  entries: TimeEntry[]
): Promise<SyncResult> {
  const url = normalizeUrl(webAppUrl);
  if (!url) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Google Apps Script Web App URL' };
  }
  try {
    // Strip heavy base64 signature data URLs before sending to Google Sheets cells
    const compactEntries = entries.map((e) => ({
      id: e.id,
      date: e.date,
      checkIn: e.checkIn,
      checkOut: e.checkOut,
      lunchHours: e.lunchHours,
      totalHours: e.totalHours,
      activities: e.activities,
      channel: e.channel || 'web',
      status: e.status,
      signedBy: e.signedBy,
      signedAt: e.signedAt,
      supervisorNote: e.supervisorNote,
    }));

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        // text/plain avoids CORS preflight on Google Apps Script Web Apps
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'syncStudent',
        student,
        entries: compactEntries,
      }),
      redirect: 'follow',
    });
    const data = (await response.json()) as SyncResult;
    return data;
  } catch (err) {
    return {
      ok: false,
      error: `ซิงค์ไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function syncAllStudentsToGoogleSheets(
  webAppUrl: string,
  students: StudentProfile[],
  allEntries: TimeEntry[]
): Promise<SyncResult> {
  const url = normalizeUrl(webAppUrl);
  if (!url) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Google Apps Script Web App URL' };
  }
  try {
    const payload = students.map((student) => ({
      student,
      entries: allEntries
        .filter((e) => e.studentId === student.id)
        .map((e) => ({
          id: e.id,
          date: e.date,
          checkIn: e.checkIn,
          checkOut: e.checkOut,
          lunchHours: e.lunchHours,
          totalHours: e.totalHours,
          activities: e.activities,
          channel: e.channel || 'web',
          status: e.status,
          signedBy: e.signedBy,
          signedAt: e.signedAt,
          supervisorNote: e.supervisorNote,
        })),
    }));

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: 'syncAll',
        students: payload,
      }),
      redirect: 'follow',
    });
    return (await response.json()) as SyncResult;
  } catch (err) {
    return {
      ok: false,
      error: `ซิงค์ทั้งหมดไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function pullStudentFromGoogleSheets(
  webAppUrl: string,
  sheetName?: string
): Promise<PullStudentResult> {
  const url = normalizeUrl(webAppUrl);
  if (!url) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่า Google Apps Script Web App URL' };
  }
  try {
    const separator = url.includes('?') ? '&' : '?';
    const qs = sheetName ? `&sheetName=${encodeURIComponent(sheetName)}` : '';
    const response = await fetch(`${url}${separator}action=pull${qs}`, {
      method: 'GET',
      redirect: 'follow',
    });
    return (await response.json()) as PullStudentResult;
  } catch (err) {
    return {
      ok: false,
      error: `ดึงข้อมูลไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
