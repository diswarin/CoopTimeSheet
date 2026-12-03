import React, { useEffect, useState } from 'react';
import { AlertCircle, Calculator, Save, X } from 'lucide-react';
import { TimeEntry } from '../types';
import {
  calculateWorkHours,
  formatHoursNumber,
  getTodayLocalDate,
  validateTimeEntry,
} from '../utils/time';

interface EntryModalProps {
  isOpen: boolean;
  editingEntry: TimeEntry | null;
  defaultLunchHours: number;
  onClose: () => void;
  onSave: (payload: {
    date: string;
    checkIn: string;
    checkOut: string;
    lunchHours: number;
    activities: string;
  }) => void;
}

export const EntryModal: React.FC<EntryModalProps> = ({
  isOpen,
  editingEntry,
  defaultLunchHours,
  onClose,
  onSave,
}) => {
  const [date, setDate] = useState(getTodayLocalDate());
  const [checkIn, setCheckIn] = useState('08:30');
  const [checkOut, setCheckOut] = useState('17:30');
  const [lunchHours, setLunchHours] = useState(String(defaultLunchHours));
  const [activities, setActivities] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingEntry) {
      setDate(editingEntry.date);
      setCheckIn(editingEntry.checkIn);
      setCheckOut(editingEntry.checkOut);
      setLunchHours(String(editingEntry.lunchHours));
      setActivities(editingEntry.activities);
    } else {
      setDate(getTodayLocalDate());
      setCheckIn('08:30');
      setCheckOut('17:30');
      setLunchHours(String(defaultLunchHours));
      setActivities('');
    }
  }, [isOpen, editingEntry, defaultLunchHours]);

  if (!isOpen) return null;

  const computedHours = calculateWorkHours(
    checkIn,
    checkOut,
    Number(lunchHours) || 0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lunch = Number(lunchHours);
    const err = validateTimeEntry(date, checkIn, checkOut, lunch, activities);
    if (err) {
      setError(err);
      return;
    }
    onSave({
      date,
      checkIn,
      checkOut,
      lunchHours: lunch,
      activities: activities.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-bold text-slate-900">
            {editingEntry ? 'แก้ไขรายการบันทึกเวลาฝึกงาน' : 'เพิ่มรายการลงเวลาฝึกงาน'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {editingEntry?.status === 'revision' && editingEntry.supervisorNote && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">หมายเหตุจากพี่เลี้ยง (ส่งกลับแก้ไข):</div>
                <div className="mt-0.5">{editingEntry.supervisorNote}</div>
              </div>
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                วันที่ปฏิบัติงาน *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                พักเที่ยง (ชั่วโมง)
              </label>
              <input
                type="number"
                step={0.5}
                min={0}
                max={8}
                value={lunchHours}
                onChange={(e) => setLunchHours(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เวลาเข้างาน *
              </label>
              <input
                type="time"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                เวลาเลิกงาน *
              </label>
              <input
                type="time"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-teal-50 border border-teal-200">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-teal-800">
              <Calculator className="w-4 h-4 text-teal-600" />
              รวมชั่วโมงทำงานสุทธิ (คำนวณอัตโนมัติ)
            </div>
            <div className="text-lg font-bold text-teal-700 font-mono-tabular">
              {formatHoursNumber(computedHours)} ชม.
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              งานที่ปฏิบัติ / รายละเอียดกิจกรรม *
            </label>
            <textarea
              rows={3}
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              placeholder="อธิบายรายละเอียดงานที่ได้รับมอบหมายหรือกิจกรรมที่ปฏิบัติในวันนั้น..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {editingEntry ? 'บันทึกการแก้ไข' : 'เพิ่มรายการ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
