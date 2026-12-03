import React, { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Globe,
  Hash,
  Link2,
  MessageCircle,
  RefreshCw,
  Send,
  Server,
  Wifi,
  X,
} from 'lucide-react';
import { defaultBotServerUrl } from '../config/env';
import { StudentProfile, TimeChannel } from '../types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
}

interface ChannelsModalProps {
  isOpen: boolean;
  student: StudentProfile;
  botServerUrl: string;
  sheetsWebAppUrl: string;
  isBotSyncing: boolean;
  onClose: () => void;
  onUpdateBindings: (lineUserId: string, discordUserId: string) => void;
  onSaveBotServerUrl: (url: string) => void;
  onSyncWithBotServer: () => Promise<void>;
  onSimulateCommand: (
    channel: Extract<TimeChannel, 'line' | 'discord'>,
    commandText: string
  ) => { ok: boolean; replyText: string };
}

export const ChannelsModal: React.FC<ChannelsModalProps> = ({
  isOpen,
  student,
  botServerUrl,
  sheetsWebAppUrl,
  isBotSyncing,
  onClose,
  onUpdateBindings,
  onSaveBotServerUrl,
  onSyncWithBotServer,
  onSimulateCommand,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'line' | 'discord'>('overview');
  const [lineUserId, setLineUserId] = useState(student.lineUserId || '');
  const [discordUserId, setDiscordUserId] = useState(student.discordUserId || '');
  const [serverUrl, setServerUrl] = useState(botServerUrl || defaultBotServerUrl);
  const [serverHealth, setServerHealth] = useState<string | null>(null);
  const [checkingServer, setCheckingServer] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // Simulator chat states
  const [lineInput, setLineInput] = useState('');
  const [lineMessages, setLineMessages] = useState<ChatMessage[]>([
    {
      id: 'init-line',
      sender: 'bot',
      text: `สวัสดีครับ ${student.fullName}! ทดสอบส่งคำสั่งลงเวลา LINE OA ได้เลย (เช่น "เข้างาน", "ออกงาน 1 พัฒนา API", "สรุป")`,
    },
  ]);

  const [discordInput, setDiscordInput] = useState('');
  const [discordMessages, setDiscordMessages] = useState<ChatMessage[]>([
    {
      id: 'init-discord',
      sender: 'bot',
      text: `พร้อมรับคำสั่ง Discord Bot สำหรับ ${student.fullName} (${student.studentCode}) แล้วครับ! ลองพิมพ์ "เข้างาน" หรือคลิกคำสั่งลัดด้านล่าง`,
    },
  ]);

  useEffect(() => {
    if (!isOpen) return;
    setLineUserId(student.lineUserId || '');
    setDiscordUserId(student.discordUserId || '');
    setServerUrl(botServerUrl || defaultBotServerUrl);
    setServerHealth(null);
  }, [isOpen, student, botServerUrl]);

  if (!isOpen) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(key);
      window.setTimeout(() => setCopiedCmd(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCheckBotServer = async () => {
    const clean = serverUrl.trim().replace(/\/+$/, '');
    setCheckingServer(true);
    setServerHealth(null);
    try {
      const res = await fetch(`${clean}/api/health`);
      const data = (await res.json()) as {
        ok: boolean;
        channels?: { line: boolean; discord: boolean };
        entriesCount?: number;
      };
      if (data.ok) {
        setServerHealth(
          `เชื่อมต่อ Bot Server สำเร็จ (รายการในระบบ: ${data.entriesCount ?? 0} รายการ | LINE: ${
            data.channels?.line ? 'พร้อม' : 'รอ Token'
          } | Discord: ${data.channels?.discord ? 'พร้อม' : 'รอ Token'})`
        );
      } else {
        setServerHealth('เซิร์ฟเวอร์ตอบกลับไม่สมบูรณ์');
      }
    } catch {
      setServerHealth(
        'ยังไม่ได้เปิด Bot Server (รันคำสั่ง npm run dev:server หากต้องการรับ Webhook จริง)'
      );
    } finally {
      setCheckingServer(false);
    }
  };

  const sendSimMessage = (
    channel: Extract<TimeChannel, 'line' | 'discord'>,
    rawText: string
  ) => {
    const text = rawText.trim();
    if (!text) return;

    const result = onSimulateCommand(channel, text);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
    };
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: result.replyText,
    };

    if (channel === 'line') {
      setLineMessages((prev) => [...prev, userMsg, botMsg]);
      setLineInput('');
    } else {
      setDiscordMessages((prev) => [...prev, userMsg, botMsg]);
      setDiscordInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                ช่องทางการลงเวลาฝึกงาน (3 ช่องทาง)
              </h3>
              <p className="text-xs text-slate-500">
                Web Portal • LINE OA • Discord — ทุกช่องทางรวมเข้าตารางเดียวและซิงค์ขึ้น Google Sheets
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

        {/* Tabs */}
        <div className="px-5 pt-3 bg-slate-50 border-b border-slate-200 flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'overview'
                ? 'border-teal-600 text-teal-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            ภาพรวม &amp; ผูกบัญชี
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('line')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'line'
                ? 'border-emerald-600 text-emerald-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            LINE OA (ตั้งค่า &amp; ทดสอบ)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('discord')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-semibold border-b-2 transition cursor-pointer ${
              activeTab === 'discord'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            Discord (ตั้งค่า &amp; ทดสอบ)
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {activeTab === 'overview' && (
            <>
              {/* 3 Channels Status Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl border border-teal-200 bg-teal-50/50">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
                      <Globe className="w-4 h-4 text-teal-600" />
                      1. Web Portal
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      พร้อมใช้งาน
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    ลงเวลาแบบเรียลไทม์ แก้ไขย้อนหลัง พิมพ์ A4 และเซ็นชื่อรับรอง
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
                      <MessageCircle className="w-4 h-4 text-emerald-600" />
                      2. LINE OA
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                      {lineUserId ? 'ผูกบัญชีแล้ว' : 'รอผูกบัญชี'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    แชทบอกบอทใน LINE OA ด้วยคำสั่ง <code>เข้างาน</code>, <code>ออกงาน</code>,{' '}
                    <code>ลงเวลา</code>
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50/40">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sm text-slate-900">
                      <Hash className="w-4 h-4 text-indigo-600" />
                      3. Discord
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                      {discordUserId ? 'ผูกบัญชีแล้ว' : 'รอผูกบัญชี'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    ใช้ Slash Commands <code>/checkin</code>, <code>/checkout</code>,{' '}
                    <code>/log</code>, <code>/status</code>
                  </p>
                </div>
              </div>

              {/* Account Binding Form */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-teal-600" />
                  <h4 className="text-sm font-bold text-slate-900">
                    ผูกบัญชี LINE OA &amp; Discord สำหรับ {student.fullName} ({student.studentCode})
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      LINE User ID
                    </label>
                    <input
                      type="text"
                      value={lineUserId}
                      onChange={(e) => setLineUserId(e.target.value)}
                      placeholder="เช่น U1234567890abcdef..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Discord User ID
                    </label>
                    <input
                      type="text"
                      value={discordUserId}
                      onChange={(e) => setDiscordUserId(e.target.value)}
                      placeholder="เช่น 987654321012345678"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-xs text-slate-500">
                    หรือพิมพ์คำสั่งในแชท:{' '}
                    <code className="px-1.5 py-0.5 bg-slate-200 rounded text-slate-800">
                      ผูกบัญชี {student.studentCode}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        copyText('bind', `ผูกบัญชี ${student.studentCode}`)
                      }
                      className="ml-2 inline-flex items-center gap-1 text-teal-700 hover:underline cursor-pointer"
                    >
                      {copiedCmd === 'bind' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      คัดลอก
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBindings(lineUserId.trim(), discordUserId.trim())
                    }
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    บันทึกการผูกบัญชี
                  </button>
                </div>
              </div>

              {/* Bot Gateway Server Connection */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4 text-slate-700" />
                  <h4 className="text-sm font-bold text-slate-900">
                    เชื่อมต่อ Bot Gateway Server (สำหรับดึงข้อมูลจริงจาก LINE OA &amp; Discord)
                  </h4>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    placeholder={defaultBotServerUrl || 'http://127.0.0.1:3001'}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={handleCheckBotServer}
                    disabled={checkingServer}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Wifi className="w-3.5 h-3.5 text-teal-600" />
                    ทดสอบ Server
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveBotServerUrl(serverUrl.trim().replace(/\/+$/, ''));
                      void onSyncWithBotServer();
                    }}
                    disabled={isBotSyncing}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isBotSyncing ? 'animate-spin' : ''}`}
                    />
                    ซิงค์กับ Bot Server
                  </button>
                </div>
                {serverHealth && (
                  <div className="text-xs px-3 py-2 rounded-lg bg-slate-100 text-slate-700">
                    {serverHealth}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'line' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Setup Instructions */}
              <div className="lg:col-span-6 space-y-3 text-xs text-slate-700">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="font-bold text-emerald-900 text-sm">
                    วิธีเชื่อมต่อ LINE Official Account
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5">
                    <li>
                      สร้าง Messaging API Channel ใน{' '}
                      <strong>LINE Developers Console</strong>
                    </li>
                    <li>
                      เลือกเชื่อมต่อได้ 2 แบบ:
                      <ul className="list-disc list-inside ml-4 mt-1 space-y-1 text-slate-600">
                        <li>
                          <strong>ผ่าน Bot Server:</strong> รัน{' '}
                          <code className="bg-white px-1 rounded">npm run dev:server</code>{' '}
                          แล้วตั้ง Webhook เป็น{' '}
                          <code className="bg-white px-1 rounded">
                            {serverUrl || defaultBotServerUrl || 'http://127.0.0.1:3001'}/webhooks/line
                          </code>
                        </li>
                        <li>
                          <strong>ผ่าน Google Apps Script โดยตรง:</strong> ใส่{' '}
                          <code className="bg-white px-1 rounded">
                            LINE_CHANNEL_ACCESS_TOKEN
                          </code>{' '}
                          ใน Script Properties แล้วใช้ Web App URL{' '}
                          {sheetsWebAppUrl ? 'ที่ตั้งค่าไว้' : ''} เป็น LINE Webhook ได้เลย
                        </li>
                      </ul>
                    </li>
                  </ol>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-800">คำสั่งที่ใช้ในแชท LINE OA:</div>
                  <div>
                    <code>ผูกบัญชี {student.studentCode}</code> — เชื่อมบัญชีนักศึกษา
                  </div>
                  <div>
                    <code>เข้างาน</code> — ลงเวลาเข้างานทันที
                  </div>
                  <div>
                    <code>ออกงาน 1 พัฒนา API</code> — ลงเวลาออก (พัก 1 ชม.)
                  </div>
                  <div>
                    <code>ลงเวลา 08:30-17:30 1 ออกแบบ UI</code> — ลงเวลาย้อนหลัง
                  </div>
                  <div>
                    <code>สรุป</code> — ดูชั่วโมงสะสมและความคืบหน้า
                  </div>
                </div>
              </div>

              {/* Interactive LINE Simulator */}
              <div className="lg:col-span-6 flex flex-col border border-slate-200 rounded-2xl overflow-hidden bg-[#7494c0]">
                <div className="px-4 py-2.5 bg-[#273246] text-white flex items-center justify-between text-xs font-semibold">
                  <span>LINE OA Simulator — บอทลงเวลาฝึกงาน</span>
                  <span className="text-[10px] text-emerald-300">บันทึกลงระบบจริง</span>
                </div>
                <div className="p-3 space-y-2.5 h-60 overflow-y-auto flex-1">
                  {lineMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs whitespace-pre-line shadow-xs ${
                          msg.sender === 'user'
                            ? 'bg-[#8de055] text-slate-900 rounded-tr-xs'
                            : 'bg-white text-slate-800 rounded-tl-xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-2.5 py-1.5 bg-slate-100 border-t border-slate-200 flex flex-wrap gap-1.5">
                  {[
                    'เข้างาน',
                    'ออกงาน 1 พัฒนาฟีเจอร์ผ่าน LINE OA',
                    'ลงเวลา 08:30-17:30 1 ทดสอบ LINE Webhook',
                    'สรุป',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => sendSimMessage('line', preset)}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 hover:border-emerald-500 text-[11px] text-slate-700 cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendSimMessage('line', lineInput);
                  }}
                  className="p-2 bg-white border-t border-slate-200 flex gap-2"
                >
                  <input
                    type="text"
                    value={lineInput}
                    onChange={(e) => setLineInput(e.target.value)}
                    placeholder="พิมพ์คำสั่ง LINE OA..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'discord' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Discord Instructions */}
              <div className="lg:col-span-6 space-y-3 text-xs text-slate-700">
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
                  <div className="font-bold text-indigo-900 text-sm">
                    วิธีเชื่อมต่อ Discord Bot &amp; Slash Commands
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5">
                    <li>
                      สร้าง Application และ Bot ใน{' '}
                      <strong>Discord Developer Portal</strong>
                    </li>
                    <li>
                      นำ <code>DISCORD_BOT_TOKEN</code> และ{' '}
                      <code>DISCORD_CLIENT_ID</code> ใส่ในไฟล์ <code>.env</code>
                    </li>
                    <li>
                      รันคำสั่ง{' '}
                      <code className="bg-white px-1.5 py-0.5 rounded">
                        npm run dev:server
                      </code>{' '}
                      บอทจะลงทะเบียน Slash Commands อัตโนมัติ (หรือตั้ง Interactions Endpoint เป็น{' '}
                      <code>/webhooks/discord</code>)
                    </li>
                  </ol>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="font-bold text-slate-800">Slash Commands ใน Discord:</div>
                  <div>
                    <code>/link student_code:{student.studentCode}</code> — ผูกบัญชี Discord
                  </div>
                  <div>
                    <code>/checkin</code> — ลงเวลาเข้างานทันที
                  </div>
                  <div>
                    <code>/checkout activities:... lunch:1</code> — ลงเวลาออกงาน
                  </div>
                  <div>
                    <code>/log time_range:08:30-17:30 activities:...</code> — ลงเวลาย้อนหลัง
                  </div>
                  <div>
                    <code>/status</code> — ดูสรุปชั่วโมงฝึกงาน
                  </div>
                </div>
              </div>

              {/* Interactive Discord Simulator */}
              <div className="lg:col-span-6 flex flex-col border border-slate-700 rounded-2xl overflow-hidden bg-[#313338] text-slate-100">
                <div className="px-4 py-2.5 bg-[#2b2d31] border-b border-slate-700 flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-slate-400" />
                    ลงเวลาฝึกงาน (Discord Simulator)
                  </span>
                  <span className="text-[10px] text-indigo-300">บันทึกลงระบบจริง</span>
                </div>
                <div className="p-3 space-y-3 h-60 overflow-y-auto flex-1">
                  {discordMessages.map((msg) => (
                    <div key={msg.id} className="text-xs">
                      <div className="font-semibold mb-0.5 flex items-center gap-1.5">
                        <span
                          className={
                            msg.sender === 'bot' ? 'text-indigo-300' : 'text-teal-300'
                          }
                        >
                          {msg.sender === 'bot' ? 'CoopTimeSheet' : student.fullName}
                        </span>
                        {msg.sender === 'bot' && (
                          <span className="px-1 py-0.2 rounded bg-indigo-600 text-[9px] text-white">
                            APP
                          </span>
                        )}
                      </div>
                      <div className="text-slate-200 whitespace-pre-line pl-0.5 leading-relaxed">
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-2.5 py-1.5 bg-[#2b2d31] border-t border-slate-700 flex flex-wrap gap-1.5">
                  {[
                    { label: '/checkin', cmd: 'เข้างาน' },
                    {
                      label: '/checkout',
                      cmd: 'ออกงาน 1 ประชุม Sprint และแก้บั๊กผ่าน Discord',
                    },
                    {
                      label: '/log 09:00-18:00',
                      cmd: 'ลงเวลา 09:00-18:00 1 พัฒนา Discord Bot',
                    },
                    { label: '/status', cmd: 'สรุป' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => sendSimMessage('discord', preset.cmd)}
                      className="px-2 py-1 rounded-lg bg-[#383a40] hover:bg-indigo-600 text-[11px] text-slate-100 cursor-pointer transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendSimMessage('discord', discordInput);
                  }}
                  className="p-2 bg-[#2b2d31] border-t border-slate-700 flex gap-2"
                >
                  <input
                    type="text"
                    value={discordInput}
                    onChange={(e) => setDiscordInput(e.target.value)}
                    placeholder="พิมพ์คำสั่งใน #ลงเวลาฝึกงาน..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[#383a40] border border-slate-600 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
