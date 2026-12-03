import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Wifi,
  X,
} from 'lucide-react';
import appsScriptCode from '../../google-apps-script/Code.gs?raw';
import { GoogleSheetsConfig } from '../types';
import { isValidAppsScriptUrl, pingGoogleSheets, SyncResult } from '../utils/sheetsSync';

interface SheetsSettingsModalProps {
  isOpen: boolean;
  config: GoogleSheetsConfig;
  isSyncing: boolean;
  onClose: () => void;
  onSaveConfig: (next: GoogleSheetsConfig) => void;
  onSyncNow: () => void;
  onPullNow: () => void;
}

export const SheetsSettingsModal: React.FC<SheetsSettingsModalProps> = ({
  isOpen,
  config,
  isSyncing,
  onClose,
  onSaveConfig,
  onSyncNow,
  onPullNow,
}) => {
  const [webAppUrl, setWebAppUrl] = useState(config.webAppUrl);
  const [sheetUrl, setSheetUrl] = useState(config.sheetUrl);
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [pingResult, setPingResult] = useState<SyncResult | null>(null);
  const [showCode, setShowCode] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setWebAppUrl(config.webAppUrl);
    setSheetUrl(config.sheetUrl);
    setPingResult(null);
  }, [isOpen, config]);

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(appsScriptCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setShowCode(true);
    }
  };

  const handleTestPing = async () => {
    setTesting(true);
    setPingResult(null);
    const res = await pingGoogleSheets(webAppUrl);
    setPingResult(res);
    if (res.ok && res.spreadsheetUrl && !sheetUrl.trim()) {
      setSheetUrl(res.spreadsheetUrl);
    }
    setTesting(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      ...config,
      webAppUrl: webAppUrl.trim(),
      sheetUrl: sheetUrl.trim(),
      autoSync: Boolean(webAppUrl.trim()),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                ตั้งค่าการเชื่อมต่อ Google Sheets (Apps Script)
              </h3>
              <p className="text-xs text-slate-500">
                ไม่ต้องใช้ API Key หรือ OAuth เพียงวางสคริปต์ใน Google Sheets แล้ว Deploy เป็น Web App
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Setup Steps Guide */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                ขั้นตอนเชื่อมต่อ Google Sheets (ทำครั้งเดียว)
              </h4>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCode((v) => !v)}
                  className="text-xs text-teal-700 hover:underline cursor-pointer font-medium"
                >
                  {showCode ? 'ซ่อนโค้ด' : 'ดูโค้ด Code.gs'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      คัดลอกโค้ดแล้ว
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      คัดลอกโค้ด Apps Script
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-teal-200 bg-white px-3 py-2.5 text-xs text-slate-700 space-y-1.5">
              <div className="font-semibold text-teal-900">ทางที่ฟรีและง่าย: AppSheet</div>
              <p>
                วางโค้ด Apps Script แล้วรีเฟรชชีต จากนั้นเลือกเมนู{' '}
                <span className="font-medium">CoopTimeSheet → เตรียมสมุด AppSheet</span>{' '}
                แล้วในสมุดใหม่เลือก{' '}
                <span className="font-medium">ส่วนขยาย → AppSheet → Create an app</span>
              </p>
              <p>
                อย่ากด Deploy ใน AppSheet ถ้ายังไม่ต้องการเสียเงิน ช่วงทดสอบใช้ฟรีได้สูงสุด 10 คน
                ถ้าจะใช้ถาวรแบบไม่ซื้อไลเซนส์ ให้เปิด Personal use only ได้ 3 คน
              </p>
              <a
                href="https://www.appsheet.com/home/startwithdata"
                target="_blank"
                rel="noreferrer"
                className="inline-flex text-teal-700 font-semibold hover:underline"
              >
                เปิด AppSheet
              </a>
            </div>

            <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside">
              <li>
                เปิดไฟล์ Google Sheets ของคุณ{' '}
                {sheetUrl && (
                  <a
                    href={sheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-teal-700 font-semibold hover:underline"
                  >
                    เปิดชีตตัวอย่าง <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </li>
              <li>
                ไปที่เมนู <strong>Extensions (ส่วนขยาย) &gt; Apps Script</strong> แล้ววางโค้ด{' '}
                <code className="px-1 py-0.5 bg-slate-200 rounded">Code.gs</code> ด้านบนทับทั้งหมดแล้วกด Save
              </li>
              <li>
                กด <strong>Deploy &gt; New deployment &gt; Web app</strong> ตั้งค่า{' '}
                <em>Execute as: Me</em> และ <em>Who has access: Anyone</em>
              </li>
              <li>คัดลอก <strong>Web app URL</strong> มาวางด้านล่างแล้วกดทดสอบการเชื่อมต่อ</li>
            </ol>

            {showCode && (
              <pre className="mt-2 p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] overflow-x-auto max-h-48 font-mono-tabular">
                {appsScriptCode}
              </pre>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Google Apps Script Web App URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={webAppUrl}
                  onChange={(e) => setWebAppUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={handleTestPing}
                  disabled={testing || !webAppUrl.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {testing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5 text-teal-600" />
                  )}
                  ทดสอบ
                </button>
              </div>
              {webAppUrl.trim() && !isValidAppsScriptUrl(webAppUrl) && (
                <p className="text-[11px] text-amber-600 mt-1">
                  URL ปกติควรขึ้นต้นด้วย https://script.google.com/macros/s/.../exec
                </p>
              )}
            </div>

            {pingResult && (
              <div
                className={`p-3 rounded-xl text-xs border ${
                  pingResult.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {pingResult.ok ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {pingResult.message} — ชื่อไฟล์:{' '}
                      <strong>{pingResult.spreadsheetName}</strong>
                    </span>
                  </div>
                ) : (
                  <div>{pingResult.error}</div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ลิงก์ไฟล์ Google Sheets (สำหรับเปิดดูรวดเร็ว)
              </label>
              <input
                type="url"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(webAppUrl.trim())}
                readOnly
                disabled
                className="rounded border-slate-300"
              />
              ซิงค์ขึ้น Google Sheets อัตโนมัติทุกครั้งที่เข้างาน ออกงาน แก้ไข หรือมีนักศึกษาใหม่
            </label>

            {config.lastSyncedAt && (
              <div className="text-xs text-slate-500">
                ซิงค์ล่าสุด: {new Date(config.lastSyncedAt).toLocaleString('th-TH')} (
                {config.lastSyncMessage || 'สำเร็จ'})
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={isSyncing || !config.webAppUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isSyncing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  ส่งข้อมูลขึ้น Sheets ทันที
                </button>
                <button
                  type="button"
                  onClick={onPullNow}
                  disabled={isSyncing || !config.webAppUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  ดึงข้อมูลจาก Sheets
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  ปิด
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                >
                  บันทึกการตั้งค่า
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
