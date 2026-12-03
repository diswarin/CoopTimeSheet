import React, { useEffect, useState } from 'react';
import { LogIn, LogOut, Plus, Timer, RotateCcw, Bot } from 'lucide-react';
import { ActiveShift } from '../types';
import { getChannelLabel } from '../utils/channels';
import {
  calculateWorkHours,
  formatHoursNumber,
  getCurrentLocalTime,
  getTodayLocalDate,
} from '../utils/time';

interface ClockInOutWidgetProps {
  activeShift: ActiveShift | undefined;
  defaultLunchHours: number;
  onClockIn: (date: string, checkIn: string) => void;
  onClockOut: (lunchHours: number, activities: string, checkOut: string) => void;
  onCancelShift: () => void;
  onOpenManualAdd: () => void;
  onOpenChannels: () => void;
}

export const ClockInOutWidget: React.FC<ClockInOutWidgetProps> = ({
  activeShift,
  defaultLunchHours,
  onClockIn,
  onClockOut,
  onCancelShift,
  onOpenManualAdd,
  onOpenChannels,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [lunchHours, setLunchHours] = useState<string>(String(defaultLunchHours));
  const [activities, setActivities] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setLunchHours(String(defaultLunchHours));
  }, [defaultLunchHours, activeShift?.startedAtIso]);

  const liveClockStr = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const liveDateStr = now.toLocaleDateString('th-TH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const currentHHmm = getCurrentLocalTime(now);

  const getElapsedText = (): string => {
    if (!activeShift) return '';
    const diffMs = Math.max(0, now.getTime() - new Date(activeShift.startedAtIso).getTime());
    const totalSec = Math.floor(diffMs / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleClockInClick = () => {
    setError('');
    onClockIn(getTodayLocalDate(now), currentHHmm);
  };

  const handleClockOutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!activeShift) return;
    const lunch = Number(lunchHours);
    if (!Number.isFinite(lunch) || lunch < 0 || lunch > 8) {
      setError('กรุณาระบุเวลาพักเที่ยงให้ถูกต้อง (0 - 8 ชม.)');
      return;
    }
    if (!activities.trim()) {
      setError('กรุณากรอกรายละเอียดงานที่ปฏิบัติวันนี้ก่อนลงเวลาออก');
      return;
    }
    onClockOut(lunch, activities.trim(), currentHHmm);
    setActivities('');
  };

  const previewHours = activeShift
    ? calculateWorkHours(activeShift.checkIn, currentHHmm, Number(lunchHours) || 0)
    : 0;

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 text-white rounded-2xl p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        {/* Live Clock */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
            <Timer className="w-7 h-7 text-teal-300" />
          </div>
          <div>
            <div className="text-xs text-teal-200/90 font-medium">{liveDateStr}</div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight font-mono-tabular mt-0.5">
              {liveClockStr}
            </div>
            {activeShift ? (
              <div className="mt-1.5 inline-flex items-center gap-2 text-xs text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                เข้างานแล้วเมื่อ {activeShift.checkIn} น. ({getChannelLabel(activeShift.channel)}) • ผ่านไป {getElapsedText()}
              </div>
            ) : (
              <div className="mt-1 text-xs text-slate-300">
                ลงเวลาได้ 3 ช่องทาง: Web Portal • LINE OA • Discord
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons when not clocked in */}
        {!activeShift && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleClockInClick}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm shadow-md transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              ลงเวลาเข้างาน (Clock In)
            </button>
            <button
              type="button"
              onClick={onOpenManualAdd}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium text-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              เพิ่มรายการ / บันทึกย้อนหลัง
            </button>
            <button
              type="button"
              onClick={onOpenChannels}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-emerald-100 font-medium text-sm transition cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              LINE OA / Discord
            </button>
          </div>
        )}
      </div>

      {/* Clock Out Form when shift is active */}
      {activeShift && (
        <form
          onSubmit={handleClockOutSubmit}
          className="mt-5 pt-5 border-t border-white/15 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-end"
        >
          <div className="lg:col-span-6">
            <label className="block text-xs font-medium text-teal-100 mb-1.5">
              งานที่ปฏิบัติ / รายละเอียดกิจกรรมวันนี้ *
            </label>
            <input
              type="text"
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              placeholder="เช่น พัฒนาโมดูล API, ทดสอบระบบ, ประชุมทีม..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-teal-100 mb-1.5">
              พักเที่ยง (ชม.)
            </label>
            <input
              type="number"
              step={0.5}
              min={0}
              max={8}
              value={lunchHours}
              onChange={(e) => setLunchHours(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
          </div>
          <div className="lg:col-span-4 flex flex-wrap items-center justify-end gap-2">
            <div className="text-xs text-teal-200 mr-auto lg:mr-2">
              สุทธิตอนนี้:{' '}
              <strong className="text-white font-mono-tabular">
                {formatHoursNumber(previewHours)} ชม.
              </strong>
            </div>
            <button
              type="button"
              onClick={onCancelShift}
              title="ยกเลิกการลงเวลาเข้าครั้งนี้"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-medium transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ยกเลิก
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-md transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              ลงเวลาเลิกงาน (Clock Out)
            </button>
          </div>

          {error && (
            <div className="lg:col-span-12 text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
        </form>
      )}
    </div>
  );
};
