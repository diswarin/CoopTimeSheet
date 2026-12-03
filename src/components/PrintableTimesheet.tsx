import React from 'react';
import { Printer, X } from 'lucide-react';
import { StudentProfile, TimeEntry } from '../types';
import { getChannelLabel } from '../utils/channels';
import {
  computeStudentSummary,
  formatHoursNumber,
  formatThaiDate,
} from '../utils/time';

interface PrintableSheetDocumentProps {
  student: StudentProfile;
  entries: TimeEntry[];
}

export const PrintableSheetDocument: React.FC<PrintableSheetDocumentProps> = ({
  student,
  entries,
}) => {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const summary = computeStudentSummary(sorted, student.targetHours);

  return (
    <div className="bg-white text-slate-900 text-[12px] leading-snug">
      {/* Header Banner */}
      <div className="text-center border-b-2 border-slate-800 pb-3 mb-4">
        <h1 className="text-lg font-bold text-slate-900">
          แบบฟอร์มบันทึกการลงเวลาปฏิบัติงานสหกิจศึกษา / ฝึกงาน
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Internship Time-Tracking &amp; Activity Log Sheet
        </p>
      </div>

      {/* Document Header Info */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 border border-slate-300 rounded-lg p-3 mb-4 bg-slate-50/50">
        <div>
          <span className="font-bold">ชื่อ-นามสกุล นักศึกษา:</span> {student.fullName}
        </div>
        <div>
          <span className="font-bold">รหัสนักศึกษา / สาขาวิชา:</span> {student.studentCode} /{' '}
          {student.major}
        </div>
        <div>
          <span className="font-bold">สถานที่ฝึกงาน / หน่วยงาน:</span> {student.company}
        </div>
        <div>
          <span className="font-bold">ผู้ควบคุมการฝึกงาน (พี่เลี้ยง):</span>{' '}
          {student.supervisorName}
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-4 gap-2 mb-4 text-center">
        <div className="border border-slate-300 rounded p-2">
          <div className="text-[10px] text-slate-500">ชั่วโมงสะสมทั้งหมด</div>
          <div className="font-bold text-sm font-mono-tabular">
            {formatHoursNumber(summary.totalHours)} ชม.
          </div>
        </div>
        <div className="border border-slate-300 rounded p-2">
          <div className="text-[10px] text-slate-500">อนุมัติแล้ว</div>
          <div className="font-bold text-sm font-mono-tabular">
            {formatHoursNumber(summary.approvedHours)} ชม.
          </div>
        </div>
        <div className="border border-slate-300 rounded p-2">
          <div className="text-[10px] text-slate-500">จำนวนวันปฏิบัติงาน</div>
          <div className="font-bold text-sm font-mono-tabular">{summary.workingDays} วัน</div>
        </div>
        <div className="border border-slate-300 rounded p-2">
          <div className="text-[10px] text-slate-500">ความคืบหน้า ({student.targetHours} ชม.)</div>
          <div className="font-bold text-sm font-mono-tabular">
            {summary.rawProgressPercent.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Table */}
      <table className="w-full border-collapse border border-slate-400 text-[11px]">
        <thead>
          <tr className="bg-slate-200 text-slate-900">
            <th className="border border-slate-400 py-1.5 px-2 text-center w-10">ลำดับ</th>
            <th className="border border-slate-400 py-1.5 px-2 text-center w-24">วันที่</th>
            <th className="border border-slate-400 py-1.5 px-1.5 text-center w-16">เข้างาน</th>
            <th className="border border-slate-400 py-1.5 px-1.5 text-center w-16">เลิกงาน</th>
            <th className="border border-slate-400 py-1.5 px-1.5 text-center w-16">พัก (ชม.)</th>
            <th className="border border-slate-400 py-1.5 px-1.5 text-center w-20">รวม (ชม.)</th>
            <th className="border border-slate-400 py-1.5 px-2 text-left">
              งานที่ปฏิบัติ / รายละเอียดกิจกรรม
            </th>
            <th className="border border-slate-400 py-1.5 px-1.5 text-center w-20">
              ช่องทาง
            </th>
            <th className="border border-slate-400 py-1.5 px-2 text-center w-28">
              ลายเซ็นผู้ควบคุมงาน
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((entry, idx) => (
            <tr key={entry.id}>
              <td className="border border-slate-400 py-1.5 px-2 text-center font-mono-tabular">
                {idx + 1}
              </td>
              <td className="border border-slate-400 py-1.5 px-2 text-center whitespace-nowrap">
                {formatThaiDate(entry.date)}
              </td>
              <td className="border border-slate-400 py-1.5 px-1.5 text-center font-mono-tabular">
                {entry.checkIn}
              </td>
              <td className="border border-slate-400 py-1.5 px-1.5 text-center font-mono-tabular">
                {entry.checkOut || '—'}
              </td>
              <td className="border border-slate-400 py-1.5 px-1.5 text-center font-mono-tabular">
                {formatHoursNumber(entry.lunchHours)}
              </td>
              <td className="border border-slate-400 py-1.5 px-1.5 text-center font-bold font-mono-tabular">
                {formatHoursNumber(entry.totalHours)}
              </td>
              <td className="border border-slate-400 py-1.5 px-2">{entry.activities}</td>
              <td className="border border-slate-400 py-1.5 px-1.5 text-center whitespace-nowrap text-[10px]">
                {getChannelLabel(entry.channel)}
              </td>
              <td className="border border-slate-400 py-1 px-1.5 text-center align-middle">
                {entry.status === 'approved' && entry.signatureDataUrl ? (
                  <img
                    src={entry.signatureDataUrl}
                    alt="ลายเซ็น"
                    className="h-8 mx-auto object-contain"
                  />
                ) : entry.status === 'approved' ? (
                  <span className="text-[10px]">อนุมัติแล้ว</span>
                ) : (
                  <span className="text-slate-400">.......................</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-bold">
            <td colSpan={5} className="border border-slate-400 py-2 px-2 text-right">
              รวมชั่วโมงปฏิบัติงานทั้งหมด
            </td>
            <td className="border border-slate-400 py-2 px-1.5 text-center font-mono-tabular">
              {formatHoursNumber(summary.totalHours)}
            </td>
            <td colSpan={3} className="border border-slate-400 py-2 px-2">
              ชั่วโมง (จากเป้าหมาย {student.targetHours} ชม.)
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Sign-off Footer */}
      <div className="grid grid-cols-2 gap-8 mt-8 pt-4 print-break-inside-avoid text-center text-xs">
        <div>
          <div className="mb-8">ลงชื่อ ....................................................... นักศึกษา</div>
          <div>({student.fullName})</div>
          <div className="text-slate-500 mt-1">วันที่ ......... / ......... / .............</div>
        </div>
        <div>
          <div className="mb-8">ลงชื่อ ....................................................... ผู้ควบคุมการฝึกงาน</div>
          <div>({student.supervisorName})</div>
          <div className="text-slate-500 mt-1">วันที่ ......... / ......... / .............</div>
        </div>
      </div>
    </div>
  );
};

interface PrintPreviewModalProps {
  isOpen: boolean;
  student: StudentProfile;
  entries: TimeEntry[];
  onClose: () => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  student,
  entries,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <div className="bg-slate-100 rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              ตัวอย่างเอกสารก่อนพิมพ์ / บันทึกเป็น PDF
            </h3>
            <p className="text-xs text-slate-500">
              ขนาดมาตรฐาน A4 สำหรับยื่นส่งอาจารย์ที่ปรึกษาหรือฝ่ายบุคคล
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              สั่งพิมพ์ / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          <div className="bg-white shadow-md rounded-lg p-6 sm:p-8 mx-auto max-w-[210mm]">
            <PrintableSheetDocument student={student} entries={entries} />
          </div>
        </div>
      </div>
    </div>
  );
};
