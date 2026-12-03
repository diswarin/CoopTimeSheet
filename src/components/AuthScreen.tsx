import React, { useEffect, useState } from 'react';
import {
  Clock,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  UserPlus,
  LogIn,
  Sparkles,
} from 'lucide-react';
import { OauthProfile } from '../auth/oauth';
import { DeveloperContact } from './DeveloperContact';
import { defaultBotServerUrl, googleLoginEnabled, showDemoAccounts } from '../config/env';
import { AuthProvider, Role, StudentProfile, UserAccount } from '../types';

interface AuthScreenProps {
  accounts: UserAccount[];
  pendingIdentity: OauthProfile | null;
  notice: string;
  onStartOauth: (provider: AuthProvider, intent: 'login' | 'signup') => void;
  onClearIdentity: () => void;
  onLogin: (account: UserAccount) => void;
  onRegister: (payload: {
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
  }) => { ok: boolean; error?: string };
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.3 35.1 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.1-3.5 5.6-6.6 7l6.3 5.3C38.2 37.3 44 32 44 24c0-1.2-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}

function LineIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.6 10.7c0-3.9-3.9-7.1-8.7-7.1S2.2 6.8 2.2 10.7c0 3.5 3.1 6.4 7.3 7l-.2 1.6c0 .2.2.3.3.2l2.1-1.4c.5.1 1 .1 1.4.1 4.8 0 8.5-3.2 8.5-7.1z"
      />
    </svg>
  );
}

function ProviderButtons({
  intent,
  onStart,
}: {
  intent: 'login' | 'signup';
  onStart: (provider: AuthProvider, intent: 'login' | 'signup') => void;
}) {
  const verb = intent === 'login' ? 'เข้าสู่ระบบ' : 'สมัคร';
  return (
    <div className="space-y-3">
      {googleLoginEnabled && (
        <button
          type="button"
          onClick={() => onStart('google', intent)}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm shadow-xs transition cursor-pointer inline-flex items-center justify-center gap-3"
        >
          <GoogleIcon />
          {verb}ด้วย Google
        </button>
      )}
      <button
        type="button"
        onClick={() => onStart('line', intent)}
        className="w-full py-2.5 px-4 rounded-xl bg-[#06C755] hover:bg-[#05b34c] text-white font-semibold text-sm shadow-xs transition cursor-pointer inline-flex items-center justify-center gap-3"
      >
        <LineIcon />
        {verb}ด้วย LINE
      </button>
    </div>
  );
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  accounts,
  pendingIdentity,
  notice,
  onStartOauth,
  onClearIdentity,
  onLogin,
  onRegister,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');

  const [regRole, setRegRole] = useState<Role>('student');
  const [regFullName, setRegFullName] = useState('');
  const [regStudentCode, setRegStudentCode] = useState('');
  const [regMajor, setRegMajor] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regSupervisorName, setRegSupervisorName] = useState('');
  const [regTargetHours, setRegTargetHours] = useState('240');
  const [adminPinOpen, setAdminPinOpen] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [adminPinBusy, setAdminPinBusy] = useState(false);

  useEffect(() => {
    if (!pendingIdentity) return;
    setRegFullName(pendingIdentity.name);
    setError('');
  }, [pendingIdentity]);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pendingIdentity) return;
    if (!regFullName.trim() || !regCompany.trim()) {
      setError('กรุณากรอกชื่อและสถานที่ฝึกงาน');
      return;
    }
    if (regRole === 'student' && (!regStudentCode.trim() || !regMajor.trim())) {
      setError('กรุณากรอกรหัสนักศึกษาและสาขาวิชา');
      return;
    }
    const res = onRegister({
      role: regRole,
      fullName: regFullName.trim(),
      email: pendingIdentity.email,
      company: regCompany.trim(),
      studentCode: regStudentCode.trim(),
      major: regMajor.trim(),
      supervisorName: regSupervisorName.trim() || 'ผู้ควบคุมการฝึกงาน',
      targetHours: Number(regTargetHours) || 240,
      authProvider: pendingIdentity.provider,
      providerUserId: pendingIdentity.providerUserId,
      pictureUrl: pendingIdentity.pictureUrl,
      linkLineBot: pendingIdentity.linkLineBot,
    });
    if (!res.ok) {
      setError(res.error || 'ไม่สามารถสมัครสมาชิกได้');
    }
  };

  const submitAdminPin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!demoSuperAdmin || adminPinBusy) return;
    setAdminPinError('');
    if (!defaultBotServerUrl) {
      setAdminPinError('ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์สำหรับตรวจ PIN');
      return;
    }
    setAdminPinBusy(true);
    try {
      const response = await fetch(new URL('/api/admin-pin', defaultBotServerUrl), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: adminPin.trim() }),
      });
      const data = (await response.json()) as { ok?: boolean };
      if (!response.ok || !data.ok) {
        setAdminPinError('PIN ไม่ถูกต้อง');
        setAdminPin('');
        return;
      }
      onLogin(demoSuperAdmin);
    } catch {
      setAdminPinError('ตรวจสอบ PIN ไม่สำเร็จ');
    } finally {
      setAdminPinBusy(false);
    }
  };

  const demoStudents = accounts.filter((a) => a.role === 'student').slice(0, 2);
  const demoSupervisor = accounts.find((a) => a.role === 'supervisor');
  const demoSuperAdmin = accounts.find((a) => a.role === 'superadmin');
  const providerLabel = pendingIdentity?.provider === 'line' ? 'LINE' : 'Google';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200/80">
        <div className="lg:col-span-5 bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-teal-100 text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Cooperative education · Google Sheets Sync
            </div>
            <div className="flex items-center gap-3 mb-4">
              <img src="/logo.png" alt="" className="w-11 h-11 rounded-xl bg-white/10" />
              <div>
                <h1 className="text-xl font-bold tracking-tight">CoopTimeSheet</h1>
                <p className="text-teal-200 text-xs">สำหรับนักศึกษาและพี่เลี้ยงผู้ควบคุมงาน</p>
              </div>
            </div>
            <p className="text-sm text-teal-100/90 leading-relaxed mt-4">
              เข้าใช้งานด้วยบัญชี LINE แล้วลงเวลาเข้า-ออกงาน คำนวณชั่วโมงทำงาน
              พร้อมระบบเซ็นชื่อรับรองดิจิทัล พิมพ์ใบส่งฝึกงาน และซิงค์ขึ้น Google Sheets
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 space-y-3 text-xs text-teal-100/85">
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-teal-300 shrink-0" />
              <span>ลงเวลาได้ 3 ช่องทาง: Web Portal • LINE OA • Discord</span>
            </div>
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Signature Pad ให้พี่เลี้ยงลงนามรับรองรายวันหรือแบบกลุ่ม</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>เชื่อมต่อ Google Sheets (Apps Script) &amp; Export Excel/PDF</span>
            </div>
            <DeveloperContact tone="dark" />
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8">
          {!pendingIdentity && (
            <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-4 h-4" />
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                สมัครใช้งานใหม่
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}
          {!error && notice && (
            <div
              className={`mb-4 px-4 py-3 rounded-xl border text-sm ${
                pendingIdentity
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {notice}
            </div>
          )}

          {pendingIdentity ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                {pendingIdentity.pictureUrl ? (
                  <img
                    src={pendingIdentity.pictureUrl}
                    alt=""
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                    {pendingIdentity.name.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {pendingIdentity.name}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    ยืนยันด้วย {providerLabel}
                    {pendingIdentity.email ? ` · ${pendingIdentity.email}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearIdentity}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  ใช้บัญชีอื่น
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('student')}
                  className={`py-2 px-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
                    regRole === 'student'
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  นักศึกษาฝึกงาน
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('supervisor')}
                  className={`py-2 px-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
                    regRole === 'supervisor'
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  พี่เลี้ยง / ผู้ควบคุมงาน
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อ-นามสกุล *
                  </label>
                  <input
                    type="text"
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="เช่น นางสาวสมหญิง ใจดี"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    สถานที่ฝึกงาน / บริษัท *
                  </label>
                  <input
                    type="text"
                    value={regCompany}
                    onChange={(e) => setRegCompany(e.target.value)}
                    placeholder="ชื่อบริษัท / หน่วยงาน"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {regRole === 'student' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        รหัสนักศึกษา *
                      </label>
                      <input
                        type="text"
                        value={regStudentCode}
                        onChange={(e) => setRegStudentCode(e.target.value)}
                        placeholder="66010001"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        สาขาวิชา *
                      </label>
                      <input
                        type="text"
                        value={regMajor}
                        onChange={(e) => setRegMajor(e.target.value)}
                        placeholder="วิทยาการคอมพิวเตอร์"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        เป้าหมาย (ชม.)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={regTargetHours}
                        onChange={(e) => setRegTargetHours(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      ชื่อผู้ควบคุมการฝึกงาน (พี่เลี้ยง)
                    </label>
                    <input
                      type="text"
                      value={regSupervisorName}
                      onChange={(e) => setRegSupervisorName(e.target.value)}
                      placeholder="เช่น คุณกิตติพงษ์ ใจดี"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition cursor-pointer mt-2"
              >
                สร้างบัญชีและเข้าใช้งาน
              </button>
            </form>
          ) : mode === 'login' ? (
            <div>
              <ProviderButtons intent="login" onStart={onStartOauth} />
              <p className="mt-3 text-xs text-slate-500 text-center">
                ใช้บัญชี LINE เดิมเพื่อเข้าสู่ระบบ
              </p>

              <div className="mt-7 pt-6 border-t border-slate-200">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  {showDemoAccounts
                    ? 'ทดลองใช้งานด่วน (คลิกเพื่อเข้าสู่ระบบทันที)'
                    : 'เข้าใช้งานด่วน'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {demoSuperAdmin && (
                    <form
                      onSubmit={submitAdminPin}
                      className="sm:col-span-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setAdminPinOpen((open) => !open);
                          setAdminPinError('');
                        }}
                        className="w-full flex items-center gap-3 text-left cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-800 truncate">
                            {demoSuperAdmin.displayName}
                          </div>
                          <div className="text-xs text-slate-600 truncate">
                            Super Admin หลัก • ต้องใส่ PIN
                          </div>
                        </div>
                      </button>
                      {adminPinOpen && (
                        <div className="mt-3 flex flex-col gap-2">
                          <label className="text-xs font-medium text-slate-700" htmlFor="admin-pin">
                            PIN
                          </label>
                          <input
                            id="admin-pin"
                            type="password"
                            inputMode="numeric"
                            autoComplete="off"
                            value={adminPin}
                            onChange={(event) => setAdminPin(event.target.value)}
                            placeholder="ใส่ PIN"
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          {adminPinError && (
                            <p className="text-xs text-rose-700">{adminPinError}</p>
                          )}
                          <button
                            type="submit"
                            disabled={adminPinBusy || adminPin.trim().length === 0}
                            className="py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed"
                          >
                            {adminPinBusy ? 'กำลังตรวจ...' : 'เข้าสู่ระบบ'}
                          </button>
                        </div>
                      )}
                    </form>
                  )}

                  {showDemoAccounts &&
                    demoStudents.map((stu) => (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => onLogin(stu)}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 text-left transition cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-800 truncate">
                            {stu.displayName}
                          </div>
                          <div className="text-xs text-slate-500">
                            นักศึกษา • รหัส {stu.username}
                          </div>
                        </div>
                      </button>
                    ))}

                  {showDemoAccounts && demoSupervisor && (
                    <button
                      type="button"
                      onClick={() => onLogin(demoSupervisor)}
                      className="sm:col-span-2 flex items-center gap-3 p-3 rounded-xl border border-amber-200 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50 text-left transition cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-800 truncate">
                          {demoSupervisor.displayName} (พี่เลี้ยง / ผู้ควบคุมงาน)
                        </div>
                        <div className="text-xs text-slate-600">
                          ตรวจเวลาฝึกงานและลงลายมือชื่อดิจิทัลให้นักศึกษา
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <ProviderButtons intent="signup" onStart={onStartOauth} />
              <p className="text-xs text-slate-500 text-center">
                หลังยืนยันตัวตนแล้ว กรอกบทบาทและข้อมูลฝึกงานเพื่อสร้างบัญชี
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export type { StudentProfile };
