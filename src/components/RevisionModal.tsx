import React, { useState, useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { TimeEntry } from '../types';
import { formatThaiDate } from '../utils/time';

interface RevisionModalProps {
  entry: TimeEntry | null;
  onClose: () => void;
  onSubmit: (entryId: string, note: string) => void;
}

export const RevisionModal: React.FC<RevisionModalProps> = ({
  entry,
  onClose,
  onSubmit,
}) => {
  const [note, setNote] = useState('');

  useEffect(() => {
    setNote(entry?.supervisorNote || '');
  }, [entry]);

  if (!entry) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(entry.id, note.trim() || 'กรุณาตรวจสอบเวลาหรือรายละเอียดงานอีกครั้ง');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">ส่งกลับให้นักศึกษาแก้ไข</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
            รายการวันที่ <strong>{formatThaiDate(entry.date)}</strong> ({entry.checkIn} -{' '}
            {entry.checkOut})
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              หมายเหตุ / สิ่งที่ต้องการให้แก้ไข
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น กรุณาระบุรายละเอียดงานที่ทำให้ชัดเจนขึ้น หรือตรวจสอบเวลาออกงาน"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold cursor-pointer"
            >
              ยืนยันส่งกลับแก้ไข
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
