import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  LogOut,
  PenTool,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserCheck,
  GraduationCap,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { DeveloperContact } from './components/DeveloperContact';
import { ChannelsModal } from './components/ChannelsModal';
import { ClockInOutWidget } from './components/ClockInOutWidget';
import { EntryModal } from './components/EntryModal';
import { HeaderProfileCard } from './components/HeaderProfileCard';
import {
  PrintableSheetDocument,
  PrintPreviewModal,
} from './components/PrintableTimesheet';
import { RevisionModal } from './components/RevisionModal';
import { SheetsSettingsModal } from './components/SheetsSettingsModal';
import { SignatureModal } from './components/SignatureModal';
import { SummaryCards } from './components/SummaryCards';
import { isSampleStudent, SupervisorStudentList } from './components/SupervisorStudentList';
import { TimesheetTable } from './components/TimesheetTable';
import { findAccountForOauth, loadOauthTicket, oauthStartUrl, readOauthCallback, OauthProfile } from './auth/oauth';
import { appEnv, defaultBotServerUrl } from './config/env';
import {
  addMissingSheetStudents,
  dedupePortalState,
  loadSheetRoster,
  mergePortalState,
  pullPortalState,
  pushPortalState,
} from './store/portalSync';
import { loadAppState, saveAppState } from './store/storage';
import {
  ActiveShift,
  AppState,
  EntryStatus,
  GoogleSheetsConfig,
  AuthProvider,
  Role,
  isReviewer,
  StudentProfile,
  TimeChannel,
  TimeEntry,
  UserAccount,
} from './types';
import {
  CHAT_COMMAND_HELP_TEXT,
  getChannelLabel,
  parseChatTimeCommand,
} from './utils/channels';
import { exportTimesheetToCsv, exportTimesheetToExcel } from './utils/export';
import {
  pullStudentFromGoogleSheets,
  syncAllStudentsToGoogleSheets,
  syncStudentToGoogleSheets,
} from './utils/sheetsSync';
import {
  calculateWorkHours,
  computeStudentSummary,
  formatHoursNumber,
  getCurrentLocalTime,
  getTodayLocalDate,
  validateTimeEntry,
} from './utils/time';

type StatusFilter = 'all' | EntryStatus;
type ChannelFilter = 'all' | TimeChannel;

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all');

  // Modals
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [channelsModalOpen, setChannelsModalOpen] = useState(false);
  const [isBotSyncing, setIsBotSyncing] = useState(false);

  // Supervisor signature & selection
  const [selectedEntryIds, setSelectedEntryIds] = useState<string[]>([]);
  const [signingEntries, setSigningEntries] = useState<TimeEntry[] | null>(null);
  const [revisionTarget, setRevisionTarget] = useState<TimeEntry | null>(null);

  // Sync & Toast
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [pendingOauth, setPendingOauth] = useState<OauthProfile | null>(null);
  const [oauthNotice, setOauthNotice] = useState('');

  const [portalReady, setPortalReady] = useState(false);
  const removedStudentIds = useRef<string[]>([]);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const serverUrl = (state.sheetsConfig.botServerUrl || defaultBotServerUrl).replace(
      /\/+$/,
      ''
    );
    let cancelled = false;
    void (async () => {
      const remote = await pullPortalState(serverUrl).catch(() => null);
      const sheetUrl = remote?.sheetsWebAppUrl || state.sheetsConfig.webAppUrl;
      const sheet = sheetUrl ? await loadSheetRoster(sheetUrl).catch(() => null) : null;
      if (cancelled) return;
      setState((prev) => {
        const shared = mergePortalState(prev, remote);
        const withSheet = sheet ? addMissingSheetStudents(shared, sheet) : shared;
        const deduped = dedupePortalState(withSheet);
        if (deduped.removedStudentIds.length > 0) {
          removedStudentIds.current = Array.from(
            new Set([...removedStudentIds.current, ...deduped.removedStudentIds])
          );
        }
        const webAppUrl = sheetUrl || prev.sheetsConfig.webAppUrl;
        return {
          ...prev,
          ...deduped.snapshot,
          accounts: prev.accounts.map((account) =>
            account.studentProfileId && deduped.movedTo[account.studentProfileId]
              ? { ...account, studentProfileId: deduped.movedTo[account.studentProfileId] }
              : account
          ),
          sheetsConfig: {
            ...prev.sheetsConfig,
            webAppUrl,
            autoSync: Boolean(webAppUrl),
          },
        };
      });
    })().finally(() => {
      if (!cancelled) setPortalReady(true);
    });
    return () => {
      cancelled = true;
    };
    // Load the shared roster once. Later edits are pushed by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!portalReady) return;
    const serverUrl = (state.sheetsConfig.botServerUrl || defaultBotServerUrl).replace(
      /\/+$/,
      ''
    );
    const snapshot = {
      students: state.students,
      entries: state.entries,
      activeShifts: state.activeShifts,
    };
    const timer = window.setTimeout(() => {
      const pendingRemoved = [...removedStudentIds.current];
      void pushPortalState(serverUrl, snapshot, pendingRemoved, {
        accounts: state.accounts.map((account) => ({
          id: account.id,
          role: account.role,
          displayName: account.displayName,
          company: account.company,
        })),
        sheetsWebAppUrl: state.sheetsConfig.webAppUrl,
      }).then((ok) => {
        if (!ok) return;
        removedStudentIds.current = removedStudentIds.current.filter(
          (id) => !pendingRemoved.includes(id)
        );
      });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [
    portalReady,
    state.students,
    state.entries,
    state.activeShifts,
    state.accounts,
    state.sheetsConfig.botServerUrl,
    state.sheetsConfig.webAppUrl,
  ]);

  const showToast = (type: ToastMessage['type'], text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4000);
  };

  const currentUser = useMemo(
    () => state.accounts.find((a) => a.id === state.currentUserId) || null,
    [state.accounts, state.currentUserId]
  );

  // Determine active student profile being viewed
  const activeStudent: StudentProfile | null = useMemo(() => {
    if (!currentUser) return null;
    if (currentUser.role === 'student') {
      return (
        state.students.find((s) => s.id === currentUser.studentProfileId) ||
        state.students[0] ||
        null
      );
    }
    return (
      state.students.find((s) => s.id === selectedStudentId) ||
      state.students[0] ||
      null
    );
  }, [currentUser, state.students, selectedStudentId]);

  useEffect(() => {
    if (isReviewer(currentUser?.role) && !selectedStudentId && state.students[0]) {
      setSelectedStudentId(state.students[0].id);
    }
  }, [currentUser, selectedStudentId, state.students]);

  useEffect(() => {
    setSelectedEntryIds([]);
  }, [activeStudent?.id, currentUser?.id]);

  const activeStudentEntries = useMemo(() => {
    if (!activeStudent) return [];
    return state.entries.filter((e) => e.studentId === activeStudent.id);
  }, [state.entries, activeStudent]);

  const filteredEntries = useMemo(() => {
    return activeStudentEntries.filter((e) => {
      const matchStatus = statusFilter === 'all' || e.status === statusFilter;
      const matchChannel =
        channelFilter === 'all' || (e.channel || 'web') === channelFilter;
      return matchStatus && matchChannel;
    });
  }, [activeStudentEntries, statusFilter, channelFilter]);

  const summary = useMemo(() => {
    if (!activeStudent) {
      return computeStudentSummary([], 240);
    }
    return computeStudentSummary(activeStudentEntries, activeStudent.targetHours);
  }, [activeStudentEntries, activeStudent]);

  const syncStudentSheet = async (nextState: AppState, studentId: string) => {
    const url = nextState.sheetsConfig.webAppUrl.trim();
    if (!url) return;
    const stu = nextState.students.find((s) => s.id === studentId);
    if (!stu) return;
    const stuEntries = nextState.entries.filter((e) => e.studentId === studentId);
    const res = await syncStudentToGoogleSheets(url, stu, stuEntries);
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        sheetsConfig: {
          ...prev.sheetsConfig,
          lastSyncedAt: res.timestamp || new Date().toISOString(),
          lastSyncMessage: res.message || 'ซิงค์อัตโนมัติสำเร็จ',
        },
      }));
    }
  };

  // Auth handlers
  const handleLogin = (account: UserAccount) => {
    setPendingOauth(null);
    setOauthNotice('');
    setState((prev) => ({ ...prev, currentUserId: account.id }));
    setStatusFilter('all');
    setChannelFilter('all');
    showToast('success', `ยินดีต้อนรับ ${account.displayName}`);
  };

  const applyOauthProfile = (profile: OauthProfile, intent: 'login' | 'signup') => {
    let matchedName = '';
    setState((prev) => {
      const found = findAccountForOauth(prev.accounts, profile);
      if (!found) return prev;
      matchedName = found.displayName;
      const linked: UserAccount = {
        ...found,
        authProvider: profile.provider,
        providerUserId: profile.providerUserId,
        email: profile.email || found.email,
        pictureUrl: profile.pictureUrl || found.pictureUrl,
      };
      return {
        ...prev,
        accounts: prev.accounts.map((account) => (account.id === found.id ? linked : account)),
        currentUserId: found.id,
      };
    });
    if (matchedName) {
      setPendingOauth(null);
      setOauthNotice('');
      setStatusFilter('all');
      setChannelFilter('all');
      showToast('success', `ยินดีต้อนรับ ${matchedName}`);
      return;
    }
    setPendingOauth(profile);
    setOauthNotice(intent === 'login' ? 'ยังไม่มีบัญชีนี้ กรอกข้อมูลฝึกงานเพื่อสมัคร' : '');
  };

  useEffect(() => {
    const callback = readOauthCallback();
    if (!callback) return;
    if (callback.error) {
      setOauthNotice(callback.error);
      return;
    }
    let cancelled = false;
    void loadOauthTicket(callback.ticket)
      .then((result) => {
        if (!cancelled) applyOauthProfile(result.profile, result.intent);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setOauthNotice(error instanceof Error ? error.message : 'ยืนยันตัวตนไม่สำเร็จ');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleStartOauth = (provider: AuthProvider, intent: 'login' | 'signup') => {
    const url = oauthStartUrl(provider, intent);
    if (!url) {
      setOauthNotice('ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์สำหรับยืนยันตัวตน');
      return;
    }
    window.location.assign(url);
  };

  const handleRegister = (payload: {
    role: Role;
    fullName: string;
    email?: string;
    company: string;
    studentCode?: string;
    major?: string;
    supervisorName?: string;
    targetHours?: number;
    authProvider: AuthProvider;
    providerUserId: string;
    pictureUrl?: string;
    linkLineBot: boolean;
  }): { ok: boolean; error?: string } => {
    const email = payload.email?.trim().toLowerCase();
    const exists = state.accounts.some(
      (account) =>
        (account.authProvider === payload.authProvider &&
          account.providerUserId === payload.providerUserId) ||
        (email &&
          (account.email?.trim().toLowerCase() === email ||
            account.username.trim().toLowerCase() === email))
    );
    if (exists) {
      return { ok: false, error: 'บัญชีนี้มีอยู่ในระบบแล้ว ให้เข้าสู่ระบบแทน' };
    }

    const accId = `acc-${Date.now()}`;
    const username = email || `${payload.authProvider}:${payload.providerUserId}`;
    if (payload.role === 'student') {
      const stuId = `stu-${Date.now()}`;
      const newStudent: StudentProfile = {
        id: stuId,
        fullName: payload.fullName,
        studentCode: payload.studentCode || username,
        major: payload.major || 'ทั่วไป',
        company: payload.company,
        supervisorName: payload.supervisorName || 'ผู้ควบคุมการฝึกงาน',
        targetHours: payload.targetHours || 240,
        defaultLunchHours: 1,
        lineUserId:
          payload.authProvider === 'line' && payload.linkLineBot
            ? payload.providerUserId
            : undefined,
      };
      const newAccount: UserAccount = {
        id: accId,
        username,
        password: '',
        role: 'student',
        displayName: payload.fullName,
        email: payload.email,
        studentProfileId: stuId,
        company: payload.company,
        authProvider: payload.authProvider,
        providerUserId: payload.providerUserId,
        pictureUrl: payload.pictureUrl,
      };
      setState((prev) => {
        const next: AppState = {
          ...prev,
          students: [...prev.students, newStudent],
          accounts: [...prev.accounts, newAccount],
          currentUserId: accId,
        };
        void syncStudentSheet(next, stuId);
        return next;
      });
    } else {
      const newAccount: UserAccount = {
        id: accId,
        username,
        password: '',
        role: 'supervisor',
        displayName: payload.fullName,
        email: payload.email,
        company: payload.company,
        authProvider: payload.authProvider,
        providerUserId: payload.providerUserId,
        pictureUrl: payload.pictureUrl,
      };
      setState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, newAccount],
        currentUserId: accId,
      }));
    }
    setPendingOauth(null);
    setOauthNotice('');
    showToast('success', 'สร้างบัญชีและเข้าสู่ระบบสำเร็จ');
    return { ok: true };
  };

  const handleLogout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
    setSelectedEntryIds([]);
  };

  // Profile update
  const handleUpdateStudent = (updated: StudentProfile) => {
    setState((prev) => {
      const next: AppState = {
        ...prev,
        students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
        accounts: prev.accounts.map((a) =>
          a.studentProfileId === updated.id
            ? { ...a, displayName: updated.fullName, company: updated.company }
            : a
        ),
      };
      void syncStudentSheet(next, updated.id);
      return next;
    });
    showToast('success', 'บันทึกข้อมูลส่วนหัวเอกสารเรียบร้อยแล้ว');
  };

  // Clock In / Clock Out
  const handleClockIn = (date: string, checkIn: string) => {
    if (!activeStudent) return;
    const nowIso = new Date().toISOString();
    const entryId = `ent-${Date.now()}`;
    const openEntry: TimeEntry = {
      id: entryId,
      studentId: activeStudent.id,
      date,
      checkIn,
      checkOut: '',
      lunchHours: activeStudent.defaultLunchHours ?? 1,
      totalHours: 0,
      activities: 'เข้างานแล้ว',
      channel: 'web',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => {
      const next: AppState = {
        ...prev,
        entries: [...prev.entries, openEntry],
        activeShifts: {
          ...prev.activeShifts,
          [activeStudent.id]: {
            studentId: activeStudent.id,
            date,
            checkIn,
            channel: 'web',
            startedAtIso: nowIso,
            entryId,
          },
        },
      };
      void syncStudentSheet(next, activeStudent.id);
      return next;
    });
    showToast('success', `บันทึกเวลาเข้างาน ${checkIn} น. แล้ว`);
  };

  const handleClockOut = (
    lunchHours: number,
    activities: string,
    checkOut: string
  ) => {
    if (!activeStudent) return;
    const shift = state.activeShifts[activeStudent.id];
    if (!shift) return;

    const totalHours = calculateWorkHours(shift.checkIn, checkOut, lunchHours);
    const nowIso = new Date().toISOString();
    const closedEntry: TimeEntry = {
      id: shift.entryId || `ent-${Date.now()}`,
      studentId: activeStudent.id,
      date: shift.date,
      checkIn: shift.checkIn,
      checkOut,
      lunchHours,
      totalHours,
      activities,
      channel: shift.channel || 'web',
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => {
      const nextActive = { ...prev.activeShifts };
      delete nextActive[activeStudent.id];
      const existing = prev.entries.find((entry) => entry.id === closedEntry.id);
      const next: AppState = {
        ...prev,
        activeShifts: nextActive,
        entries: existing
          ? prev.entries.map((entry) =>
              entry.id === closedEntry.id
                ? { ...entry, ...closedEntry, createdAt: entry.createdAt }
                : entry
            )
          : [...prev.entries, closedEntry],
      };
      void syncStudentSheet(next, activeStudent.id);
      return next;
    });
    showToast('success', `ลงเวลาเลิกงาน (${checkOut} น.) และบันทึกรายการแล้ว`);
  };

  const handleCancelShift = () => {
    if (!activeStudent) return;
    const entryId = state.activeShifts[activeStudent.id]?.entryId;
    setState((prev) => {
      const nextActive = { ...prev.activeShifts };
      delete nextActive[activeStudent.id];
      const next: AppState = {
        ...prev,
        activeShifts: nextActive,
        entries: entryId ? prev.entries.filter((entry) => entry.id !== entryId) : prev.entries,
      };
      void syncStudentSheet(next, activeStudent.id);
      return next;
    });
    showToast('info', 'ยกเลิกรายการเข้างานปัจจุบันแล้ว');
  };

  // Manual Entry Add/Edit/Delete
  const handleSaveEntryModal = (payload: {
    date: string;
    checkIn: string;
    checkOut: string;
    lunchHours: number;
    activities: string;
  }) => {
    if (!activeStudent) return;
    const totalHours = calculateWorkHours(
      payload.checkIn,
      payload.checkOut,
      payload.lunchHours
    );
    const nowIso = new Date().toISOString();

    if (editingEntry) {
      setState((prev) => {
        const next: AppState = {
          ...prev,
          entries: prev.entries.map((e) =>
            e.id === editingEntry.id
              ? {
                  ...e,
                  ...payload,
                  totalHours,
                  status: 'pending',
                  supervisorNote: undefined,
                  updatedAt: nowIso,
                }
              : e
          ),
        };
        void syncStudentSheet(next, activeStudent.id);
        return next;
      });
      showToast('success', 'แก้ไขรายการบันทึกเวลาเรียบร้อยแล้ว');
    } else {
      const newEntry: TimeEntry = {
        id: `ent-${Date.now()}`,
        studentId: activeStudent.id,
        ...payload,
        totalHours,
        channel: 'web',
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => {
        const next: AppState = {
          ...prev,
          entries: [...prev.entries, newEntry],
        };
        void syncStudentSheet(next, activeStudent.id);
        return next;
      });
      showToast('success', 'เพิ่มรายการบันทึกเวลาเรียบร้อยแล้ว');
    }

    setEntryModalOpen(false);
    setEditingEntry(null);
  };

  const handleDeleteEntry = (entryId: string) => {
    if (!activeStudent) return;
    setState((prev) => {
      const next: AppState = {
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entryId),
      };
      void syncStudentSheet(next, activeStudent.id);
      return next;
    });
    showToast('info', 'ลบรายการบันทึกเวลาแล้ว');
  };

  // Supervisor signature & revision
  const handleToggleSelectEntry = (id: string) => {
    setSelectedEntryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllPending = () => {
    const pendingIds = filteredEntries
      .filter((e) => e.status !== 'approved')
      .map((e) => e.id);
    if (pendingIds.length === 0) return;
    const allSelected = pendingIds.every((id) => selectedEntryIds.includes(id));
    setSelectedEntryIds(allSelected ? [] : pendingIds);
  };

  const handleOpenBatchSign = () => {
    const targets = activeStudentEntries.filter((e) =>
      selectedEntryIds.includes(e.id)
    );
    if (targets.length === 0) return;
    setSigningEntries(targets);
  };

  const handleConfirmSignature = (
    signatureDataUrl: string,
    saveForReuse: boolean
  ) => {
    if (!currentUser || !activeStudent || !signingEntries) return;
    const targetIds = new Set(signingEntries.map((e) => e.id));
    const nowIso = new Date().toISOString();

    setState((prev) => {
      const nextSavedSigs = { ...prev.savedSupervisorSignatures };
      if (saveForReuse) {
        nextSavedSigs[currentUser.id] = signatureDataUrl;
      }
      const next: AppState = {
        ...prev,
        savedSupervisorSignatures: nextSavedSigs,
        entries: prev.entries.map((e) =>
          targetIds.has(e.id)
            ? {
                ...e,
                status: 'approved',
                signatureDataUrl,
                signedBy: currentUser.displayName,
                signedAt: nowIso,
                supervisorNote: undefined,
                updatedAt: nowIso,
              }
            : e
        ),
      };
      void syncStudentSheet(next, activeStudent.id);
      return next;
    });

    showToast(
      'success',
      `ลงนามอนุมัติเรียบร้อยแล้ว ${signingEntries.length} รายการ`
    );
    setSigningEntries(null);
    setSelectedEntryIds([]);
  };

  const handleSubmitRevision = (entryId: string, note: string) => {
    if (!activeStudent) return;
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const next: AppState = {
        ...prev,
        entries: prev.entries.map((e) =>
          e.id === entryId
            ? {
                ...e,
                status: 'revision',
                supervisorNote: note,
                updatedAt: nowIso,
              }
            : e
        ),
      };
      void syncStudentSheet(next, activeStudent.id);
      return next;
    });
    setRevisionTarget(null);
    showToast('info', 'ส่งรายการกลับให้นักศึกษาแก้ไขแล้ว');
  };

  // Google Sheets sync
  const handleSaveSheetsConfig = (nextConfig: GoogleSheetsConfig) => {
    setState((prev) => ({
      ...prev,
      sheetsConfig: nextConfig,
    }));
    showToast('success', 'บันทึกการตั้งค่า Google Sheets แล้ว');
  };

  const handleSyncNow = async () => {
    if (!state.sheetsConfig.webAppUrl) {
      setSheetsModalOpen(true);
      return;
    }
    setIsSyncing(true);
    const res =
      isReviewer(currentUser?.role)
        ? await syncAllStudentsToGoogleSheets(
            state.sheetsConfig.webAppUrl,
            state.students,
            state.entries
          )
        : activeStudent
        ? await syncStudentToGoogleSheets(
            state.sheetsConfig.webAppUrl,
            activeStudent,
            activeStudentEntries
          )
        : { ok: false, error: 'ไม่พบข้อมูลนักศึกษา' };

    setIsSyncing(false);
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        sheetsConfig: {
          ...prev.sheetsConfig,
          sheetUrl: res.spreadsheetUrl || prev.sheetsConfig.sheetUrl,
          lastSyncedAt: res.timestamp || new Date().toISOString(),
          lastSyncMessage: res.message || 'ซิงค์สำเร็จ',
        },
      }));
      showToast('success', res.message || 'ซิงค์ข้อมูลขึ้น Google Sheets สำเร็จ');
    } else {
      showToast('error', res.error || 'เกิดข้อผิดพลาดในการซิงค์');
    }
  };

  const handlePullFromSheets = async () => {
    if (!state.sheetsConfig.webAppUrl || !activeStudent) return;
    setIsSyncing(true);
    const sheetName = `${activeStudent.studentCode}_${activeStudent.fullName}`;
    const res = await pullStudentFromGoogleSheets(
      state.sheetsConfig.webAppUrl,
      sheetName
    );
    setIsSyncing(false);

    if (!res.ok) {
      showToast('error', res.error || 'ไม่สามารถดึงข้อมูลจาก Google Sheets ได้');
      return;
    }

    const pulledRows = res.entries || [];
    if (pulledRows.length === 0) {
      showToast('info', 'ไม่พบข้อมูลรายการลงเวลาในชีตนี้');
      return;
    }

    const nowIso = new Date().toISOString();
    const mappedEntries: TimeEntry[] = pulledRows.map((r, idx) => {
      const isApproved = r.approvalText.includes('อนุมัติ');
      return {
        id: `pulled-${Date.now()}-${idx}`,
        studentId: activeStudent.id,
        date: r.date,
        checkIn: r.checkIn,
        checkOut: r.checkOut,
        lunchHours: r.lunchHours,
        totalHours:
          r.totalHours || calculateWorkHours(r.checkIn, r.checkOut, r.lunchHours),
        activities: r.activities,
        channel: r.channel || 'web',
        status: isApproved ? 'approved' : 'pending',
        signedBy: isApproved ? activeStudent.supervisorName : undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    });

    setState((prev) => ({
      ...prev,
      entries: [
        ...prev.entries.filter((e) => e.studentId !== activeStudent.id),
        ...mappedEntries,
      ],
    }));
    showToast('success', `นำเข้าข้อมูล ${mappedEntries.length} รายการจาก Google Sheets แล้ว`);
    setSheetsModalOpen(false);
  };

  // 3-Channel (Web / LINE OA / Discord) handlers
  const handleUpdateChannelBindings = (
    lineUserId: string,
    discordUserId: string
  ) => {
    if (!activeStudent) return;
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === activeStudent.id
          ? {
              ...s,
              lineUserId: lineUserId || undefined,
              discordUserId: discordUserId || undefined,
            }
          : s
      ),
    }));
    showToast('success', 'บันทึกการผูกบัญชี LINE OA & Discord แล้ว');
  };

  const handleSaveBotServerUrl = (url: string) => {
    setState((prev) => ({
      ...prev,
      sheetsConfig: {
        ...prev.sheetsConfig,
        botServerUrl: url,
      },
    }));
  };

  const handleDeleteSampleStudents = async () => {
    if (currentUser?.role !== 'superadmin') return;
    const samples = state.students.filter(isSampleStudent);
    if (samples.length === 0) return;
    const confirmed = window.confirm(
      `ลบนักศึกษาตัวอย่าง ${samples.length} คน พร้อมบัญชีและรายการเวลาทั้งหมด?`
    );
    if (!confirmed) return;

    const removedIds = new Set(samples.map((student) => student.id));
    const students = state.students.filter((student) => !removedIds.has(student.id));
    const entries = state.entries.filter((entry) => !removedIds.has(entry.studentId));
    const accounts = state.accounts.filter(
      (account) => !account.studentProfileId || !removedIds.has(account.studentProfileId)
    );
    const activeShifts = { ...state.activeShifts };
    for (const studentId of removedIds) {
      delete activeShifts[studentId];
    }

    setState((prev) => ({
      ...prev,
      students,
      entries,
      accounts,
      activeShifts,
    }));
    if (removedIds.has(selectedStudentId)) {
      setSelectedStudentId(students[0]?.id ?? '');
    }

    const serverUrl = (state.sheetsConfig.botServerUrl || defaultBotServerUrl).replace(
      /\/+$/,
      ''
    );
    try {
      const response = await fetch(`${serverUrl}/api/sync-from-portal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          students,
          entries,
          activeShifts,
          removedStudentIds: [...removedIds],
        }),
      });
      if (!response.ok) {
        showToast('success', `ลบในหน้านี้แล้ว ${samples.length} คน แต่เซิร์ฟเวอร์ยังไม่รับการลบ`);
        return;
      }
    } catch {
      showToast('success', `ลบในหน้านี้แล้ว ${samples.length} คน`);
      return;
    }
    showToast('success', `ลบนักศึกษาตัวอย่าง ${samples.length} คนแล้ว`);
  };

  const handleSyncWithBotServer = async () => {
    const serverUrl = (
      state.sheetsConfig.botServerUrl || defaultBotServerUrl
    ).replace(/\/+$/, '');
    setIsBotSyncing(true);
    try {
      const response = await fetch(`${serverUrl}/api/sync-from-portal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          students: state.students,
          entries: state.entries,
          activeShifts: state.activeShifts,
          sheetsWebAppUrl: state.sheetsConfig.webAppUrl,
        }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        students?: StudentProfile[];
        entries?: TimeEntry[];
        activeShifts?: Record<string, ActiveShift>;
      };
      if (data.ok && data.entries && data.students) {
        setState((prev) => ({
          ...prev,
          students: data.students || prev.students,
          entries: data.entries || prev.entries,
          activeShifts: data.activeShifts ?? prev.activeShifts,
        }));
        showToast('success', 'ซิงค์ข้อมูลระหว่าง Web Portal และ Bot Server สำเร็จ');
      } else {
        showToast('error', 'ไม่สามารถซิงค์กับ Bot Server ได้');
      }
    } catch {
      showToast('error', 'ไม่พบ Bot Server ที่ ' + serverUrl);
    } finally {
      setIsBotSyncing(false);
    }
  };

  const handleSimulateChatCommand = (
    channel: Extract<TimeChannel, 'line' | 'discord'>,
    rawText: string
  ): { ok: boolean; replyText: string } => {
    if (!activeStudent) {
      return { ok: false, replyText: 'ไม่พบข้อมูลนักศึกษา' };
    }
    const now = new Date();
    const today = getTodayLocalDate(now);
    const hhmm = getCurrentLocalTime(now);
    const channelLabel = getChannelLabel(channel);
    const parsed = parseChatTimeCommand(rawText, activeStudent.defaultLunchHours);

    if (parsed.type === 'help') {
      return { ok: true, replyText: CHAT_COMMAND_HELP_TEXT };
    }

    if (parsed.type === 'link') {
      const found = state.students.find(
        (s) => s.studentCode.toLowerCase() === parsed.studentCode.toLowerCase()
      );
      if (!found) {
        return {
          ok: false,
          replyText: `❌ ไม่พบรหัสนักศึกษา "${parsed.studentCode}"`,
        };
      }
      const demoId = `${channel === 'line' ? 'U' : 'D'}_${found.studentCode}`;
      setState((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === found.id
            ? channel === 'line'
              ? { ...s, lineUserId: demoId }
              : { ...s, discordUserId: demoId }
            : s
        ),
      }));
      return {
        ok: true,
        replyText: `✅ ผูกบัญชี ${channelLabel} กับ ${found.fullName} (${found.studentCode}) สำเร็จ`,
      };
    }

    if (parsed.type === 'checkin') {
      const checkInTime = parsed.time ? parsed.time.padStart(5, '0') : hhmm;
      if (state.activeShifts[activeStudent.id]) {
        const cur = state.activeShifts[activeStudent.id];
        return {
          ok: false,
          replyText: `⏱️ เข้างานไว้แล้วเมื่อ ${cur.checkIn} น. (${getChannelLabel(cur.channel)})`,
        };
      }
      const entryId = `ent-${Date.now()}`;
      const nowIso = now.toISOString();
      const openEntry: TimeEntry = {
        id: entryId,
        studentId: activeStudent.id,
        date: today,
        checkIn: checkInTime,
        checkOut: '',
        lunchHours: activeStudent.defaultLunchHours ?? 1,
        totalHours: 0,
        activities: 'เข้างานแล้ว',
        channel,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => {
        const next: AppState = {
          ...prev,
          entries: [...prev.entries, openEntry],
          activeShifts: {
            ...prev.activeShifts,
            [activeStudent.id]: {
              studentId: activeStudent.id,
              date: today,
              checkIn: checkInTime,
              channel,
              startedAtIso: nowIso,
              entryId,
            },
          },
        };
        void syncStudentSheet(next, activeStudent.id);
        return next;
      });
      showToast('success', `ลงเวลาเข้างานผ่าน ${channelLabel} (${checkInTime} น.)`);
      return {
        ok: true,
        replyText: `🟢 ลงเวลาเข้างานผ่าน ${channelLabel} สำเร็จ!\n👤 ${activeStudent.fullName}\n📅 ${today} • 🕒 ${checkInTime} น.`,
      };
    }

    if (parsed.type === 'checkout') {
      const shift = state.activeShifts[activeStudent.id];
      if (!shift) {
        return {
          ok: false,
          replyText: `⚠️ ยังไม่มีรายการเข้างาน กรุณาพิมพ์ "เข้างาน" หรือ "ลงเวลา 08:30-17:30 1 รายละเอียดงาน"`,
        };
      }
      const checkOutTime = parsed.time ? parsed.time.padStart(5, '0') : hhmm;
      const netHours = calculateWorkHours(
        shift.checkIn,
        checkOutTime,
        parsed.lunchHours
      );
      const nowIso = now.toISOString();
      const closedEntry: TimeEntry = {
        id: shift.entryId || `ent-${Date.now()}`,
        studentId: activeStudent.id,
        date: shift.date,
        checkIn: shift.checkIn,
        checkOut: checkOutTime,
        lunchHours: parsed.lunchHours,
        totalHours: netHours,
        activities: parsed.activities,
        channel,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => {
        const nextActive = { ...prev.activeShifts };
        delete nextActive[activeStudent.id];
        const existing = prev.entries.find((entry) => entry.id === closedEntry.id);
        const next: AppState = {
          ...prev,
          activeShifts: nextActive,
          entries: existing
            ? prev.entries.map((entry) =>
                entry.id === closedEntry.id
                  ? { ...entry, ...closedEntry, createdAt: entry.createdAt }
                  : entry
              )
            : [...prev.entries, closedEntry],
        };
        void syncStudentSheet(next, activeStudent.id);
        return next;
      });
      showToast('success', `บันทึกเวลาออกงานผ่าน ${channelLabel} แล้ว`);
      return {
        ok: true,
        replyText: `🟡 ลงเวลาออกงานผ่าน ${channelLabel} สำเร็จ!\n🕒 ${shift.checkIn} - ${checkOutTime} น. (สุทธิ ${formatHoursNumber(netHours)} ชม.)\n📝 ${parsed.activities}`,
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
        return { ok: false, replyText: `❌ ${err}` };
      }
      const totalHours = calculateWorkHours(
        parsed.checkIn,
        parsed.checkOut,
        parsed.lunchHours
      );
      const nowIso = now.toISOString();
      const newEntry: TimeEntry = {
        id: `ent-${Date.now()}`,
        studentId: activeStudent.id,
        date: today,
        checkIn: parsed.checkIn,
        checkOut: parsed.checkOut,
        lunchHours: parsed.lunchHours,
        totalHours,
        activities: parsed.activities,
        channel,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setState((prev) => {
        const next: AppState = {
          ...prev,
          entries: [...prev.entries, newEntry],
        };
        void syncStudentSheet(next, activeStudent.id);
        return next;
      });
      showToast('success', `บันทึกเวลาผ่าน ${channelLabel} (+${formatHoursNumber(totalHours)} ชม.)`);
      return {
        ok: true,
        replyText: `✅ บันทึกเวลาผ่าน ${channelLabel} สำเร็จ!\n🕒 ${parsed.checkIn} - ${parsed.checkOut} น. (สุทธิ ${formatHoursNumber(totalHours)} ชม.)\n📝 ${parsed.activities}`,
      };
    }

    if (parsed.type === 'status') {
      const curSummary = computeStudentSummary(
        activeStudentEntries,
        activeStudent.targetHours
      );
      return {
        ok: true,
        replyText: `📊 สรุป ${activeStudent.fullName}\nสะสม: ${formatHoursNumber(curSummary.totalHours)} / ${activeStudent.targetHours} ชม. (${curSummary.rawProgressPercent.toFixed(1)}%)\nปฏิบัติงาน: ${curSummary.workingDays} วัน`,
      };
    }

    return {
      ok: false,
      replyText: `ไม่เข้าใจคำสั่ง "${rawText}"\n\n${CHAT_COMMAND_HELP_TEXT}`,
    };
  };

  if (!currentUser || (currentUser.role === 'student' && !activeStudent)) {
    return (
      <AuthScreen
        accounts={state.accounts}
        pendingIdentity={pendingOauth}
        notice={oauthNotice}
        onStartOauth={handleStartOauth}
        onClearIdentity={() => {
          setPendingOauth(null);
          setOauthNotice('');
        }}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  if (!activeStudent) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="w-9 h-9 rounded-xl" />
              <div>
                <h1 className="text-sm font-bold text-slate-900">CoopTimeSheet</h1>
                <p className="text-xs text-slate-500">{currentUser.displayName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              ออกจากระบบ
            </button>
          </div>
        </header>
        <main className="max-w-xl mx-auto px-4 py-16 text-center">
          <h2 className="text-lg font-bold text-slate-900">ยังไม่มีนักศึกษาในระบบ</h2>
          <p className="mt-2 text-sm text-slate-600">
            เมื่อนักศึกษาสมัครด้วย LINE รายชื่อจะแสดงที่นี่เพื่อตรวจเวลาและลงนาม
          </p>
        </main>
      </div>
    );
  }

  const activeShift = state.activeShifts[activeStudent.id];
  const isSheetsConnected = Boolean(state.sheetsConfig.webAppUrl.trim());

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Screen UI (Hidden when printing) */}
      <div className="no-print">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 space-y-2">
            <div className="flex items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate flex items-center gap-2">
                    CoopTimeSheet
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide shrink-0 ${
                        appEnv === 'production'
                          ? 'bg-slate-900 text-white'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {appEnv === 'production' ? 'Production' : 'Demo'}
                    </span>
                  </h1>
                  <div className="text-xs text-slate-500 truncate">
                    {currentUser.role === 'superadmin' ? (
                      <span className="inline-flex items-center gap-1 max-w-full text-indigo-700 font-medium">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Super Admin: {currentUser.displayName}
                          {currentUser.email ? (
                            <span className="hidden lg:inline"> · {currentUser.email}</span>
                          ) : null}
                        </span>
                      </span>
                    ) : currentUser.role === 'supervisor' ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">พี่เลี้ยง: {currentUser.displayName}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">นักศึกษา: {currentUser.displayName}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium transition cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
                ออก
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChannelsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/70 text-xs font-semibold text-emerald-800 transition cursor-pointer"
                title="จัดการและทดสอบช่องทางลงเวลา (Web / LINE OA / Discord)"
              >
                <Bot className="w-4 h-4 text-emerald-600" />
                3 ช่องทาง
              </button>

              <button
                type="button"
                onClick={() => setSheetsModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition cursor-pointer"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isSheetsConnected ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Sheets
                <Settings className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isSheetsConnected && (
                <button
                  type="button"
                  onClick={handleSyncNow}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  ซิงค์
                </button>
              )}

              {state.sheetsConfig.sheetUrl && (
                <a
                  href={state.sheetsConfig.sheetUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="เปิด Google Sheets"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 transition"
                >
                  เปิดชีต
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={() => exportTimesheetToExcel(activeStudent, activeStudentEntries)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition cursor-pointer"
                title="ดาวน์โหลดไฟล์ Excel (.xlsx)"
              >
                <FileSpreadsheet className="w-4 h-4 text-teal-600" />
                Excel
              </button>

              <button
                type="button"
                onClick={() => exportTimesheetToCsv(activeStudent, activeStudentEntries)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition cursor-pointer"
                title="ดาวน์โหลดไฟล์ CSV"
              >
                <FileText className="w-4 h-4 text-slate-500" />
                CSV
              </button>

              <button
                type="button"
                onClick={() => setPrintPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                พิมพ์ / PDF
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <section className="rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3">
            <div className="text-sm font-semibold text-teal-950">ใช้งานฟรีบน AppSheet</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-700">
              ไม่ต้องเช่าโฮสต์ วางโค้ด Apps Script แล้วเลือกเมนู CoopTimeSheet → เตรียมสมุด AppSheet
              จากนั้นในสมุดใหม่เลือก ส่วนขยาย → AppSheet → Create an app
              อย่ากด Deploy ที่เริ่มคิดเงิน ช่วงทดสอบใช้ฟรีได้สูงสุด 10 คน
              และถ้าเปิด Personal use only จะใช้ถาวรได้ 3 คนโดยไม่ซื้อไลเซนส์
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSheetsModalOpen(true)}
                className="inline-flex items-center px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
              >
                ดูขั้นตอน
              </button>
              <a
                href={state.sheetsConfig.sheetUrl || 'https://www.appsheet.com/home/startwithdata'}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center px-3 py-1.5 rounded-xl border border-teal-200 bg-white text-teal-800 text-xs font-semibold"
              >
                {state.sheetsConfig.sheetUrl ? 'เปิดชีต' : 'เปิด AppSheet'}
              </a>
            </div>
          </section>
          {/* Supervisor Multi-student Selector */}
          {isReviewer(currentUser.role) && (
            <SupervisorStudentList
              students={state.students}
              allEntries={state.entries}
              selectedStudentId={activeStudent.id}
              onSelectStudent={setSelectedStudentId}
              onDeleteSampleStudents={
                currentUser.role === 'superadmin' ? handleDeleteSampleStudents : undefined
              }
            />
          )}

          {/* Student Real-Time Clock In/Out Widget */}
          {currentUser.role === 'student' && (
            <ClockInOutWidget
              activeShift={activeShift}
              defaultLunchHours={activeStudent.defaultLunchHours}
              onClockIn={handleClockIn}
              onClockOut={handleClockOut}
              onCancelShift={handleCancelShift}
              onOpenManualAdd={() => {
                setEditingEntry(null);
                setEntryModalOpen(true);
              }}
              onOpenChannels={() => setChannelsModalOpen(true)}
            />
          )}

          {/* Document Header Card */}
          <HeaderProfileCard
            student={activeStudent}
            editable={currentUser.role === 'student'}
            onUpdate={handleUpdateStudent}
          />

          {/* 3 Summary KPI Cards */}
          <SummaryCards summary={summary} targetHours={activeStudent.targetHours} />

          {/* Filter & Action Toolbar above Table */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: `ทั้งหมด (${activeStudentEntries.length})` },
                  { key: 'approved', label: `อนุมัติแล้ว (${summary.approvedCount})` },
                  { key: 'pending', label: `รอลงนาม (${summary.pendingCount})` },
                  { key: 'revision', label: `แก้ไข (${summary.revisionCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                    statusFilter === tab.key
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value as ChannelFilter)}
                aria-label="กรองตามช่องทางการลงเวลา"
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white border border-slate-200 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
              >
                <option value="all">ทุกช่องทาง</option>
                <option value="web">Web Portal</option>
                <option value="line">LINE OA</option>
                <option value="discord">Discord</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              {currentUser.role === 'student' && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEntry(null);
                    setEntryModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  เพิ่มรายการบันทึกเวลา
                </button>
              )}

              {isReviewer(currentUser.role) && (
                <button
                  type="button"
                  onClick={handleOpenBatchSign}
                  disabled={selectedEntryIds.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold shadow-xs transition cursor-pointer disabled:cursor-not-allowed"
                >
                  <PenTool className="w-4 h-4" />
                  ลงนามอนุมัติที่เลือก ({selectedEntryIds.length} รายการ)
                </button>
              )}
            </div>
          </div>

          {/* Timesheet Table */}
          <TimesheetTable
            entries={filteredEntries}
            viewerRole={currentUser.role}
            selectedIds={selectedEntryIds}
            onToggleSelect={handleToggleSelectEntry}
            onToggleSelectAllPending={handleToggleSelectAllPending}
            onEditEntry={(entry) => {
              setEditingEntry(entry);
              setEntryModalOpen(true);
            }}
            onDeleteEntry={handleDeleteEntry}
            onSignSingleEntry={(entry) => setSigningEntries([entry])}
            onRequestRevision={(entry) => setRevisionTarget(entry)}
          />
        </main>
        <footer className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
          <DeveloperContact tone="light" />
        </footer>
      </div>

      {/* Print-Only Formal A4 Document */}
      <div className="hidden print-only">
        <PrintableSheetDocument
          student={activeStudent}
          entries={activeStudentEntries}
        />
      </div>

      {/* Modals */}
      <EntryModal
        isOpen={entryModalOpen}
        editingEntry={editingEntry}
        defaultLunchHours={activeStudent.defaultLunchHours}
        onClose={() => {
          setEntryModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntryModal}
      />

      <SignatureModal
        isOpen={Boolean(signingEntries && signingEntries.length > 0)}
        signerName={currentUser.displayName}
        savedSignatureUrl={state.savedSupervisorSignatures[currentUser.id]}
        targetCount={signingEntries?.length || 0}
        targetHoursSum={
          signingEntries?.reduce((sum, e) => sum + e.totalHours, 0) || 0
        }
        onClose={() => setSigningEntries(null)}
        onConfirm={handleConfirmSignature}
      />

      <RevisionModal
        entry={revisionTarget}
        onClose={() => setRevisionTarget(null)}
        onSubmit={handleSubmitRevision}
      />

      <PrintPreviewModal
        isOpen={printPreviewOpen}
        student={activeStudent}
        entries={activeStudentEntries}
        onClose={() => setPrintPreviewOpen(false)}
      />

      <SheetsSettingsModal
        isOpen={sheetsModalOpen}
        config={state.sheetsConfig}
        isSyncing={isSyncing}
        onClose={() => setSheetsModalOpen(false)}
        onSaveConfig={handleSaveSheetsConfig}
        onSyncNow={handleSyncNow}
        onPullNow={handlePullFromSheets}
      />

      <ChannelsModal
        isOpen={channelsModalOpen}
        student={activeStudent}
        botServerUrl={state.sheetsConfig.botServerUrl || defaultBotServerUrl}
        sheetsWebAppUrl={state.sheetsConfig.webAppUrl}
        isBotSyncing={isBotSyncing}
        onClose={() => setChannelsModalOpen(false)}
        onUpdateBindings={handleUpdateChannelBindings}
        onSaveBotServerUrl={handleSaveBotServerUrl}
        onSyncWithBotServer={handleSyncWithBotServer}
        onSimulateCommand={handleSimulateChatCommand}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 no-print">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium ${
              toast.type === 'success'
                ? 'bg-emerald-900 text-white border-emerald-700'
                : toast.type === 'error'
                ? 'bg-rose-900 text-white border-rose-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-teal-300" />
            <span>{toast.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
