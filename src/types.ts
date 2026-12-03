export type Role = 'student' | 'supervisor' | 'superadmin';

export function isReviewer(role: Role | undefined): boolean {
  return role === 'supervisor' || role === 'superadmin';
}

export type EntryStatus = 'pending' | 'approved' | 'revision';

export type TimeChannel = 'web' | 'line' | 'discord';

export type AuthProvider = 'google' | 'line';

export interface UserAccount {
  id: string;
  username: string;
  password: string;
  role: Role;
  displayName: string;
  email?: string;
  studentProfileId?: string;
  company?: string;
  authProvider?: AuthProvider;
  providerUserId?: string;
  pictureUrl?: string;
}

export interface StudentProfile {
  id: string;
  fullName: string;
  studentCode: string;
  major: string;
  company: string;
  supervisorName: string;
  targetHours: number;
  defaultLunchHours: number;
  lineUserId?: string;
  discordUserId?: string;
}

export interface TimeEntry {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // HH:mm
  checkOut: string; // HH:mm
  lunchHours: number;
  totalHours: number;
  activities: string;
  channel: TimeChannel;
  status: EntryStatus;
  signatureDataUrl?: string;
  signedBy?: string;
  signedAt?: string;
  supervisorNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActiveShift {
  studentId: string;
  date: string; // YYYY-MM-DD
  checkIn: string; // HH:mm
  channel: TimeChannel;
  startedAtIso: string;
  entryId?: string;
}

export interface GoogleSheetsConfig {
  webAppUrl: string;
  sheetUrl: string;
  autoSync: boolean;
  botServerUrl?: string;
  lastSyncedAt?: string;
  lastSyncMessage?: string;
}

export interface AppState {
  accounts: UserAccount[];
  students: StudentProfile[];
  entries: TimeEntry[];
  activeShifts: Record<string, ActiveShift>;
  sheetsConfig: GoogleSheetsConfig;
  currentUserId: string | null;
  savedSupervisorSignatures: Record<string, string>;
}

export interface StudentSummary {
  totalHours: number;
  approvedHours: number;
  pendingHours: number;
  workingDays: number;
  progressPercent: number;
  rawProgressPercent: number;
  remainingHours: number;
  approvedCount: number;
  pendingCount: number;
  revisionCount: number;
}
