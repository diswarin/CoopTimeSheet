import { defaultBotServerUrl, defaultSheetsWebAppUrl, isDemo } from '../config/env';
import { AppState, StudentProfile, TimeEntry, UserAccount } from '../types';
import { calculateWorkHours } from '../utils/time';

const STORAGE_KEY = 'internship_timesheet_system_v1';

export const REFERENCE_GEMINI_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1UvJiEzBAWUpbs7HnLF9ZQT4wQIpSoEFr9hYD1e-khdE/edit';

function makeSeedSignatureSvg(name: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="72" viewBox="0 0 220 72">
    <path d="M18 48 C 34 18, 52 16, 56 44 C 60 60, 74 20, 92 36 C 102 44, 118 28, 134 38 C 148 46, 174 26, 198 34" fill="none" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 56 Q 110 48, 196 54" fill="none" stroke="#0f766e" stroke-width="1.4" stroke-linecap="round" opacity="0.6"/>
    <text x="110" y="68" text-anchor="middle" font-size="10" fill="#475569" font-family="sans-serif">${name}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createInitialState(): AppState {
  const demoSignature = makeSeedSignatureSvg('อ.กิตติพงษ์ ใจดี');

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

  const accounts: UserAccount[] = [
    {
      id: 'acc-stu-1',
      username: '65011024',
      password: '1234',
      role: 'student',
      displayName: 'นายธนากร ศรีสุข',
      studentProfileId: 'stu-1',
      company: 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
    },
    {
      id: 'acc-stu-2',
      username: '65011089',
      password: '1234',
      role: 'student',
      displayName: 'นางสาวพิมพ์ชนก วัฒนา',
      studentProfileId: 'stu-2',
      company: 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
    },
    {
      id: 'acc-sup-1',
      username: 'mentor',
      password: '1234',
      role: 'supervisor',
      displayName: 'คุณกิตติพงษ์ ใจดี',
      company: 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
    },
    {
      id: 'acc-super-1',
      username: 'admin',
      password: '1234',
      role: 'superadmin',
      displayName: 'คุณดิษย์วรินทร์ สายพนัส',
      email: 'diswarin4848@gmail.com',
    },
  ];

  const nowIso = new Date().toISOString();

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
      signatureDataUrl: demoSignature,
      signedBy: 'คุณกิตติพงษ์ ใจดี',
      signedAt: '2026-11-25T18:00:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ent-2',
      studentId: 'stu-1',
      date: '2026-11-26',
      checkIn: '08:30',
      checkOut: '17:30',
      lunchHours: 1,
      totalHours: calculateWorkHours('08:30', '17:30', 1),
      activities: 'ออกแบบ Wireframe และ Component UI หน้า Dashboard สำหรับระบบจัดการคำร้องด้วย React + Tailwind CSS',
      channel: 'line',
      status: 'approved',
      signatureDataUrl: demoSignature,
      signedBy: 'คุณกิตติพงษ์ ใจดี',
      signedAt: '2026-11-26T18:10:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ent-3',
      studentId: 'stu-1',
      date: '2026-11-27',
      checkIn: '08:45',
      checkOut: '18:00',
      lunchHours: 1,
      totalHours: calculateWorkHours('08:45', '18:00', 1),
      activities: 'พัฒนา REST API เชื่อมต่อฐานข้อมูล PostgreSQL และเขียน Unit Test สำหรับโมดูลยืนยันตัวตน',
      channel: 'discord',
      status: 'approved',
      signatureDataUrl: demoSignature,
      signedBy: 'คุณกิตติพงษ์ ใจดี',
      signedAt: '2026-11-28T09:00:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ent-4',
      studentId: 'stu-1',
      date: '2026-11-30',
      checkIn: '08:30',
      checkOut: '17:30',
      lunchHours: 1,
      totalHours: calculateWorkHours('08:30', '17:30', 1),
      activities: 'ปรับปรุง Query ฐานข้อมูลเพื่อลดเวลาโหลดหน้ารายงาน และประชุม Sprint Review ร่วมกับทีม',
      channel: 'web',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ent-5',
      studentId: 'stu-1',
      date: '2026-12-01',
      checkIn: '08:30',
      checkOut: '17:45',
      lunchHours: 1,
      totalHours: calculateWorkHours('08:30', '17:45', 1),
      activities: 'สร้างสคริปต์ Google Apps Script เชื่อมต่อการส่งออกข้อมูลรายงานอัตโนมัติและทดสอบการซิงค์',
      channel: 'line',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ent-6',
      studentId: 'stu-2',
      date: '2026-11-26',
      checkIn: '09:00',
      checkOut: '18:00',
      lunchHours: 1,
      totalHours: calculateWorkHours('09:00', '18:00', 1),
      activities: 'วิเคราะห์ UX Flow ของระบบลงทะเบียน และจัดทำแบบประเมินการใช้งานร่วมกับผู้ใช้',
      channel: 'web',
      status: 'approved',
      signatureDataUrl: demoSignature,
      signedBy: 'คุณกิตติพงษ์ ใจดี',
      signedAt: '2026-11-27T10:00:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'ent-7',
      studentId: 'stu-2',
      date: '2026-11-27',
      checkIn: '09:00',
      checkOut: '17:30',
      lunchHours: 1,
      totalHours: calculateWorkHours('09:00', '17:30', 1),
      activities: 'ออกแบบ Design System (Typography, Color Palette, Form Controls) บน Figma และส่งมอบให้ทีม Dev',
      channel: 'discord',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  if (!isDemo) {
    const admin = accounts.find((a) => a.role === 'superadmin');
    return {
      accounts: admin ? [admin] : [],
      students: [],
      entries: [],
      activeShifts: {},
      sheetsConfig: {
        webAppUrl: defaultSheetsWebAppUrl,
        botServerUrl: defaultBotServerUrl,
        sheetUrl: REFERENCE_GEMINI_SHEET_URL,
        autoSync: Boolean(defaultSheetsWebAppUrl),
      },
      currentUserId: null,
      savedSupervisorSignatures: admin
        ? { [admin.id]: makeSeedSignatureSvg('ดิษย์วรินทร์ สายพนัส') }
        : {},
    };
  }

  return {
    accounts,
    students,
    entries,
    activeShifts: {},
    sheetsConfig: {
      webAppUrl: '',
      sheetUrl: REFERENCE_GEMINI_SHEET_URL,
      autoSync: false,
    },
    currentUserId: null,
    savedSupervisorSignatures: {
      'acc-sup-1': demoSignature,
      'acc-super-1': makeSeedSignatureSvg('ดิษย์วรินทร์ สายพนัส'),
    },
  };
}

function ensureSuperAdmin(
  accounts: UserAccount[],
  seed: UserAccount | undefined
): UserAccount[] {
  if (!seed) return accounts;
  const index = accounts.findIndex(
    (a) =>
      a.id === seed.id ||
      a.username.toLowerCase() === seed.username.toLowerCase() ||
      (seed.email && a.email?.toLowerCase() === seed.email.toLowerCase())
  );
  if (index === -1) return [seed, ...accounts];
  const current = accounts[index];
  const next: UserAccount = {
    ...current,
    role: 'superadmin',
    displayName: seed.displayName,
    email: seed.email,
  };
  return accounts.map((a, i) => (i === index ? next : a));
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const fallback = createInitialState();
    const entries = Array.isArray(parsed.entries)
      ? parsed.entries.map((e) => ({ ...e, channel: e.channel || 'web' }))
      : fallback.entries;
    const storedAccounts =
      parsed.accounts && parsed.accounts.length > 0 ? parsed.accounts : fallback.accounts;
    const superAdmin = fallback.accounts.find((a) => a.id === 'acc-super-1');
    const accounts = ensureSuperAdmin(storedAccounts, superAdmin);
    const storedSheets = parsed.sheetsConfig ?? fallback.sheetsConfig;
    return {
      accounts,
      students: Array.isArray(parsed.students) ? parsed.students : fallback.students,
      entries,
      activeShifts: parsed.activeShifts ?? {},
      sheetsConfig: {
        ...fallback.sheetsConfig,
        ...storedSheets,
        webAppUrl: storedSheets.webAppUrl || defaultSheetsWebAppUrl,
        botServerUrl: storedSheets.botServerUrl || defaultBotServerUrl,
        autoSync: Boolean(storedSheets.webAppUrl || defaultSheetsWebAppUrl),
      },
      currentUserId: parsed.currentUserId ?? null,
      savedSupervisorSignatures: {
        ...fallback.savedSupervisorSignatures,
        ...(parsed.savedSupervisorSignatures ?? {}),
        ...(parsed.savedSupervisorSignatures?.['acc-super-1']
          ? {}
          : { 'acc-super-1': fallback.savedSupervisorSignatures['acc-super-1'] }),
      },
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function resetAppState(): AppState {
  const initial = createInitialState();
  saveAppState(initial);
  return initial;
}
