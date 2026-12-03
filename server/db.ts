import fs from 'node:fs';
import path from 'node:path';
import type { ActiveShift, StudentProfile, TimeEntry } from '../src/types';
import { calculateWorkHours } from '../src/utils/time';

export interface ServerDatabase {
  students: StudentProfile[];
  entries: TimeEntry[];
  activeShifts: Record<string, ActiveShift>;
  sheetsWebAppUrl: string;
  accounts?: { id: string; role: string; displayName: string; company?: string; lineUserId?: string }[];
  mentorLineIds?: string[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_PATH = path.join(DATA_DIR, 'timesheet-db.json');

export function createSeedDatabase(): ServerDatabase {
  const nowIso = new Date().toISOString();
  const students: StudentProfile[] = [
    {
      id: 'stu-1',
      fullName: 'นายธนากร ศรีสุข',
      studentCode: '65011024',
      major: 'วิทยาการคอมพิวเตอร์',
      company: 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
      supervisorName: 'คุณกิตติพงษ์ ใจดี (Senior Software Engineer)',
      targetHours: 240,
      defaultLunchHours: 1,
      lineUserId: 'U_DEMO_65011024',
      discordUserId: 'D_DEMO_65011024',
    },
    {
      id: 'stu-2',
      fullName: 'นางสาวพิมพ์ชนก วัฒนา',
      studentCode: '65011089',
      major: 'เทคโนโลยีสารสนเทศ',
      company: 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
      supervisorName: 'คุณกิตติพงษ์ ใจดี (Senior Software Engineer)',
      targetHours: 320,
      defaultLunchHours: 1,
    },
  ];

  const entries: TimeEntry[] = [
    {
      id: 'ent-1',
      studentId: 'stu-1',
      date: '2026-11-25',
      checkIn: '08:30',
      checkOut: '17:30',
      lunchHours: 1,
      totalHours: calculateWorkHours('08:30', '17:30', 1),
      activities: 'ปฐมนิเทศนักศึกษาฝึกงาน ศึกษาสถาปัตยกรรมระบบ และตั้งค่า Environment (Git, Docker, Node.js)',
      channel: 'web',
      status: 'approved',
      signedBy: 'คุณกิตติพงษ์ ใจดี',
      signedAt: '2026-11-25T18:00:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return {
    students,
    entries,
    activeShifts: {},
    sheetsWebAppUrl: process.env.GOOGLE_APPS_SCRIPT_URL || '',
  };
}

export function loadServerDb(): ServerDatabase {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const seed = createSeedDatabase();
      saveServerDb(seed);
      return seed;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
    const seed = createSeedDatabase();
    return {
      students: parsed.students?.length ? parsed.students : seed.students,
      entries: Array.isArray(parsed.entries) ? parsed.entries : seed.entries,
      activeShifts: parsed.activeShifts ?? {},
      sheetsWebAppUrl: parsed.sheetsWebAppUrl || process.env.GOOGLE_APPS_SCRIPT_URL || '',
    };
  } catch {
    return createSeedDatabase();
  }
}

export function saveServerDb(db: ServerDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}
