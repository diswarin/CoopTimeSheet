import React from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  PenTool,
  RotateCcw,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { Role, TimeEntry, isReviewer } from '../types';
import { formatHoursNumber, formatThaiDate } from '../utils/time';
import { ChannelBadge } from './ChannelBadge';

interface TimesheetTableProps {
  entries: TimeEntry[];
  viewerRole: Role;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAllPending: () => void;
  onEditEntry: (entry: TimeEntry) => void;
  onDeleteEntry: (id: string) => void;
  onSignSingleEntry: (entry: TimeEntry) => void;
  onRequestRevision: (entry: TimeEntry) => void;
}

export const TimesheetTable: React.FC<TimesheetTableProps> = ({
  entries,
  viewerRole,
  selectedIds,
  onToggleSelect,
  onToggleSelectAllPending,
  onEditEntry,
  onDeleteEntry,
  onSignSingleEntry,
  onRequestRevision,
}) => {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const totalHours = sorted.reduce((sum, item) => sum + (Number(item.totalHours) || 0), 0);
  const pendingOrRevision = sorted.filter((e) => e.status !== 'approved');
  const allSelectableChecked =
    pendingOrRevision.length > 0 &&
    pendingOrRevision.every((e) => selectedIds.includes(e.id));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            ตารางบันทึกการลงเวลาฝึกงาน
          </h3>
          <p className="text-xs text-slate-500">
            คำนวณชั่วโมงทำงานสุทธิอัตโนมัติ (เวลาเลิกงาน - เวลาเข้างาน - พักเที่ยง)
          </p>
        </div>
        <div className="text-xs text-slate-500">
          ทั้งหมด <strong className="text-slate-800">{sorted.length}</strong> รายการ
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-800 text-white text-xs">
              {isReviewer(viewerRole) && (
                <th className="py-3 px-3 text-center w-10">
                  <input
                    type="checkbox"
                    checked={allSelectableChecked}
                    onChange={onToggleSelectAllPending}
                    title="เลือกทั้งหมดที่รอลงนาม"
                    className="rounded border-slate-400 cursor-pointer"
                  />
                </th>
              )}
              <th className="py-3 px-3 text-center w-14">ลำดับ</th>
              <th className="py-3 px-3 whitespace-nowrap">วันที่</th>
              <th className="py-3 px-3 text-center whitespace-nowrap">เวลาเข้างาน</th>
              <th className="py-3 px-3 text-center whitespace-nowrap">เวลาเลิกงาน</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">พักเที่ยง (ชม.)</th>
              <th className="py-3 px-3 text-right whitespace-nowrap">รวมชั่วโมงทำงาน</th>
              <th className="py-3 px-4 min-w-[200px]">งานที่ปฏิบัติ / รายละเอียดกิจกรรม</th>
              <th className="py-3 px-3 text-center whitespace-nowrap">ช่องทาง</th>
              <th className="py-3 px-3 text-center min-w-[160px]">ลายเซ็นผู้ควบคุมงาน</th>
              <th className="py-3 px-3 text-right whitespace-nowrap no-print">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {sorted.length === 0 ? (
              <tr>
                <td
                  colSpan={isReviewer(viewerRole) ? 11 : 10}
                  className="py-12 px-4 text-center text-slate-500 text-sm"
                >
                  ยังไม่มีรายการลงเวลาฝึกงาน กดปุ่ม{' '}
                  <strong className="text-teal-700">&ldquo;ลงเวลาเข้างาน&rdquo;</strong>{' '}
                  หรือ <strong className="text-teal-700">&ldquo;เพิ่มรายการ&rdquo;</strong>{' '}
                  เพื่อเริ่มต้นบันทึก
                </td>
              </tr>
            ) : (
              sorted.map((entry, index) => {
                const isSelected = selectedIds.includes(entry.id);
                return (
                  <tr
                    key={entry.id}
                    className={`hover:bg-slate-50/80 transition ${
                      entry.status === 'revision' ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    {isReviewer(viewerRole) && (
                      <td className="py-3 px-3 text-center">
                        {entry.status !== 'approved' ? (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onToggleSelect(entry.id)}
                            className="rounded border-slate-300 cursor-pointer"
                          />
                        ) : (
                          <span className="text-emerald-600 text-xs">✓</span>
                        )}
                      </td>
                    )}
                    <td className="py-3 px-3 text-center font-mono-tabular text-slate-600">
                      {index + 1}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-800">
                      <div>{formatThaiDate(entry.date)}</div>
                      <div className="text-[11px] text-slate-400 font-mono-tabular">
                        {entry.date}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-mono-tabular text-slate-700">
                      {entry.checkIn}
                    </td>
                    <td className="py-3 px-3 text-center font-mono-tabular text-slate-700">
                      {entry.checkOut || '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tabular text-slate-600">
                      {formatHoursNumber(entry.lunchHours)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-tabular font-bold text-teal-700">
                      {formatHoursNumber(entry.totalHours)} ชม.
                    </td>
                    <td className="py-3 px-4 text-slate-700 leading-relaxed">
                      <div>{entry.activities}</div>
                      {entry.status === 'revision' && entry.supervisorNote && (
                        <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          หมายเหตุพี่เลี้ยง: {entry.supervisorNote}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <ChannelBadge channel={entry.channel} />
                    </td>
                    <td className="py-3 px-3 text-center">
                      {entry.status === 'approved' ? (
                        <div className="flex flex-col items-center">
                          {entry.signatureDataUrl ? (
                            <img
                              src={entry.signatureDataUrl}
                              alt={`ลายเซ็น ${entry.signedBy || ''}`}
                              className="h-10 max-w-[140px] object-contain"
                            />
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              อนุมัติแล้ว
                            </span>
                          )}
                          <span className="text-[10px] text-slate-500 mt-0.5">
                            {entry.signedBy || 'พี่เลี้ยง'}
                          </span>
                        </div>
                      ) : entry.status === 'revision' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                          <RotateCcw className="w-3 h-3" />
                          ส่งกลับแก้ไข
                        </span>
                      ) : !entry.checkOut ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-medium">
                          <Clock className="w-3 h-3" />
                          กำลังปฏิบัติงาน
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                          <Clock className="w-3 h-3" />
                          รอพี่เลี้ยงลงนาม
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right no-print">
                      {viewerRole === 'student' ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            disabled={entry.status === 'approved'}
                            title={
                              entry.status === 'approved'
                                ? 'รายการที่อนุมัติแล้วไม่สามารถแก้ไขได้'
                                : 'แก้ไขรายการ'
                            }
                            className={`p-1.5 rounded-lg transition ${
                              entry.status === 'approved'
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-500 hover:text-teal-700 hover:bg-teal-50 cursor-pointer'
                            }`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            disabled={entry.status === 'approved'}
                            title={
                              entry.status === 'approved'
                                ? 'รายการที่อนุมัติแล้วไม่สามารถลบได้'
                                : 'ลบรายการ'
                            }
                            className={`p-1.5 rounded-lg transition ${
                              entry.status === 'approved'
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer'
                            }`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : !entry.checkOut ? (
                        <span className="text-xs text-slate-400">รอออกงาน</span>
                      ) : (
                        <div className="inline-flex items-center gap-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onSignSingleEntry(entry)}
                            title="ลงลายมือชื่ออนุมัติ"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                            ลงนาม
                          </button>
                          {entry.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => onRequestRevision(entry)}
                              title="ส่งกลับแก้ไข"
                              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {sorted.length > 0 && (
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <td
                  colSpan={isReviewer(viewerRole) ? 6 : 5}
                  className="py-3 px-3 text-right text-xs sm:text-sm"
                >
                  รวมยอดชั่วโมงทำงานทั้งหมด
                </td>
                <td className="py-3 px-3 text-right font-mono-tabular text-teal-700 text-base">
                  {formatHoursNumber(totalHours)} ชม.
                </td>
                <td colSpan={4} className="py-3 px-4 text-xs text-slate-500 font-normal">
                  จากทั้งหมด {sorted.length} รายการบันทึก
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};
