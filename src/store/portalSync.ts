import { ActiveShift, StudentProfile, TimeEntry } from '../types';

export interface PortalSnapshot {
  students: StudentProfile[];
  entries: TimeEntry[];
  activeShifts: Record<string, ActiveShift>;
  sheetsWebAppUrl?: string;
}

export function shiftMap(value: unknown): Record<string, ActiveShift> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as Record<string, ActiveShift>;
}

export function mergePortalState(
  local: PortalSnapshot,
  remote: Partial<PortalSnapshot> | null | undefined
): PortalSnapshot {
  const students = new Map(local.students.map((student) => [student.id, student]));
  for (const student of remote?.students ?? []) {
    if (!student?.id) continue;
    const prev = students.get(student.id);
    students.set(student.id, {
      ...prev,
      ...student,
      lineUserId: student.lineUserId || prev?.lineUserId,
      discordUserId: student.discordUserId || prev?.discordUserId,
    });
  }

  const entries = new Map(local.entries.map((entry) => [entry.id, entry]));
  for (const entry of remote?.entries ?? []) {
    if (!entry?.id) continue;
    const prev = entries.get(entry.id);
    if (!prev || (entry.updatedAt || '') >= (prev.updatedAt || '')) {
      entries.set(entry.id, { ...entry, channel: entry.channel || 'web' });
    }
  }

  return {
    students: Array.from(students.values()),
    entries: Array.from(entries.values()),
    activeShifts: { ...local.activeShifts, ...shiftMap(remote?.activeShifts) },
  };
}

export async function pullPortalState(serverUrl: string): Promise<PortalSnapshot | null> {
  const response = await fetch(`${serverUrl.replace(/\/+$/, '')}/api/state`);
  if (!response.ok) return null;
  const data = (await response.json()) as {
    ok?: boolean;
    students?: StudentProfile[];
    entries?: TimeEntry[];
    activeShifts?: unknown;
    sheetsWebAppUrl?: string;
  };
  if (!data.ok) return null;
  return {
    students: Array.isArray(data.students) ? data.students : [],
    entries: Array.isArray(data.entries) ? data.entries : [],
    activeShifts: shiftMap(data.activeShifts),
    sheetsWebAppUrl: typeof data.sheetsWebAppUrl === 'string' ? data.sheetsWebAppUrl : '',
  };
}

export interface SheetRosterRow {
  studentCode?: string | number;
  fullName?: string;
  major?: string;
  company?: string;
  supervisorName?: string;
  targetHours?: number;
  lineUserId?: string;
  discordUserId?: string;
}

export function studentCodeKey(code: string): string {
  const trimmed = code.trim();
  if (/^\d+$/.test(trimmed)) return trimmed.replace(/^0+/, '') || '0';
  return trimmed.toLowerCase();
}

export function studentFromSheetRow(row: SheetRosterRow): StudentProfile | null {
  const studentCode = String(row.studentCode ?? '').trim();
  const fullName = String(row.fullName ?? '').trim();
  if (!studentCode || studentCode === 'undefined' || !fullName) return null;
  return {
    id: `stu-${studentCode}`,
    fullName,
    studentCode,
    major: String(row.major || 'ทั่วไป'),
    company: String(row.company || ''),
    supervisorName: String(row.supervisorName || 'ผู้ควบคุมการฝึกงาน'),
    targetHours: Number(row.targetHours) || 240,
    defaultLunchHours: 1,
    lineUserId: row.lineUserId ? String(row.lineUserId) : undefined,
    discordUserId: row.discordUserId ? String(row.discordUserId) : undefined,
  };
}

export function addMissingSheetStudents(
  current: PortalSnapshot,
  incoming: PortalSnapshot
): PortalSnapshot {
  const codes = new Set(current.students.map((student) => studentCodeKey(student.studentCode)));
  const students = incoming.students.filter(
    (student) => !codes.has(studentCodeKey(student.studentCode))
  );
  const ids = new Set(students.map((student) => student.id));
  return mergePortalState(current, {
    students,
    entries: incoming.entries.filter((entry) => ids.has(entry.studentId)),
    activeShifts: {},
  });
}

interface SheetPullEntry {
  date?: string;
  checkIn?: string;
  checkOut?: string;
  lunchHours?: number;
  totalHours?: number;
  activities?: string;
  channel?: TimeEntry['channel'];
  approvalText?: string;
}

function sheetEntry(studentId: string, row: SheetPullEntry, index: number): TimeEntry | null {
  if (!row.date || !row.checkIn) return null;
  const approved = String(row.approvalText || '').includes('อนุมัติ');
  const now = new Date().toISOString();
  return {
    id: `sheet-${studentId}-${index}`,
    studentId,
    date: String(row.date),
    checkIn: String(row.checkIn),
    checkOut: row.checkOut ? String(row.checkOut) : '',
    lunchHours: Number(row.lunchHours) || 0,
    totalHours: Number(row.totalHours) || 0,
    activities: String(row.activities || ''),
    channel: row.channel === 'line' || row.channel === 'discord' ? row.channel : 'web',
    status: approved ? 'approved' : 'pending',
    createdAt: now,
    updatedAt: now,
  };
}

export async function loadSheetRoster(webAppUrl: string): Promise<PortalSnapshot> {
  const empty = { students: [], entries: [], activeShifts: {} };
  const url = webAppUrl.trim();
  if (!url) return empty;
  const separator = url.includes('?') ? '&' : '?';
  const listed = (await (
    await fetch(`${url}${separator}action=listStudents`, { redirect: 'follow' })
  ).json()) as { students?: SheetRosterRow[] };
  const students = (listed.students ?? [])
    .map(studentFromSheetRow)
    .filter((student): student is StudentProfile => Boolean(student));
  const entries: TimeEntry[] = [];
  for (const student of students) {
    const sheetName = `${student.studentCode}_${student.fullName}`;
    const pulled = (await (
      await fetch(
        `${url}${separator}action=pull&sheetName=${encodeURIComponent(sheetName)}`,
        { redirect: 'follow' }
      )
    ).json()) as { entries?: SheetPullEntry[] };
    (pulled.entries ?? []).forEach((row, index) => {
      const entry = sheetEntry(student.id, row, index);
      if (entry) entries.push(entry);
    });
  }
  return { students, entries, activeShifts: {} };
}

export function dedupePortalState(snapshot: PortalSnapshot): {
  snapshot: PortalSnapshot;
  removedStudentIds: string[];
  movedTo: Record<string, string>;
} {
  const entryCount = new Map<string, number>();
  for (const entry of snapshot.entries) {
    entryCount.set(entry.studentId, (entryCount.get(entry.studentId) ?? 0) + 1);
  }
  const groups = new Map<string, StudentProfile[]>();
  for (const student of snapshot.students) {
    const key = studentCodeKey(student.studentCode || student.id);
    groups.set(key, [...(groups.get(key) ?? []), student]);
  }

  const students: StudentProfile[] = [];
  const movedTo: Record<string, string> = {};
  for (const group of groups.values()) {
    const [winner, ...rest] = [...group].sort((a, b) => studentRank(b, entryCount) - studentRank(a, entryCount));
    students.push(winner);
    for (const duplicate of rest) movedTo[duplicate.id] = winner.id;
  }

  const removedStudentIds = Object.keys(movedTo);
  const entries = snapshot.entries.map((entry) =>
    movedTo[entry.studentId] ? { ...entry, studentId: movedTo[entry.studentId] } : entry
  );
  const activeShifts = { ...snapshot.activeShifts };
  for (const [from, to] of Object.entries(movedTo)) {
    if (activeShifts[from] && !activeShifts[to]) {
      activeShifts[to] = { ...activeShifts[from], studentId: to };
    }
    delete activeShifts[from];
  }
  return { snapshot: { students, entries, activeShifts }, removedStudentIds, movedTo };
}

function studentRank(student: StudentProfile, entryCount: Map<string, number>): number {
  const key = studentCodeKey(student.studentCode || '');
  const keepsLeadingZero = student.studentCode.trim() !== key && student.studentCode.trim().startsWith('0');
  const generatedFromSheet = student.id === `stu-${student.studentCode.trim()}` || student.id === `stu-${key}`;
  return (entryCount.get(student.id) ?? 0) * 100 + (keepsLeadingZero ? 10 : 0) + (generatedFromSheet ? 0 : 5);
}

export interface PortalAccountNotice {
  id: string;
  role: string;
  displayName: string;
  company?: string;
}

export async function pushPortalState(
  serverUrl: string,
  snapshot: PortalSnapshot,
  removedStudentIds: string[] = [],
  extra: { accounts?: PortalAccountNotice[]; sheetsWebAppUrl?: string } = {}
): Promise<boolean> {
  const response = await fetch(`${serverUrl.replace(/\/+$/, '')}/api/sync-from-portal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      students: snapshot.students,
      entries: snapshot.entries,
      activeShifts: snapshot.activeShifts,
      removedStudentIds,
      accounts: extra.accounts ?? [],
      sheetsWebAppUrl: extra.sheetsWebAppUrl || undefined,
    }),
  });
  return response.ok;
}
