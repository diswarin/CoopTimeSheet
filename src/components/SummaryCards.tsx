import React from 'react';
import { CalendarCheck2, Clock, Target, CheckCircle2 } from 'lucide-react';
import { StudentSummary } from '../types';
import { formatHoursNumber } from '../utils/time';

interface SummaryCardsProps {
  summary: StudentSummary;
  targetHours: number;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  targetHours,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Card 1: Total Hours */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">ยอดรวมชั่วโมงที่บันทึกแล้ว</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900 font-mono-tabular">
                {formatHoursNumber(summary.totalHours)}
              </span>
              <span className="text-sm font-medium text-slate-500">
                / {formatHoursNumber(targetHours)} ชม.
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            อนุมัติแล้ว {formatHoursNumber(summary.approvedHours)} ชม.
          </span>
          <span className="text-amber-600 font-medium">
            รอตรวจ {formatHoursNumber(summary.pendingHours)} ชม.
          </span>
        </div>
      </div>

      {/* Card 2: Working Days */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">จำนวนวันที่ปฏิบัติงานจริง</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-slate-900 font-mono-tabular">
                {summary.workingDays}
              </span>
              <span className="text-sm font-medium text-slate-500">วัน</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            เฉลี่ย{' '}
            <strong className="text-slate-700 font-mono-tabular">
              {summary.workingDays > 0
                ? formatHoursNumber(summary.totalHours / summary.workingDays)
                : '0'}
            </strong>{' '}
            ชม./วัน
          </span>
          <span>
            รับรองแล้ว <strong className="text-slate-700">{summary.approvedCount}</strong> รายการ
          </span>
        </div>
      </div>

      {/* Card 3: Target Progress */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">ความคืบหน้าเทียบเป้าหมาย</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-3xl font-bold text-teal-700 font-mono-tabular">
                {summary.rawProgressPercent.toFixed(1)}%
              </span>
              <span className="text-xs text-slate-500">
                {summary.remainingHours > 0
                  ? `(เหลืออีก ${formatHoursNumber(summary.remainingHours)} ชม.)`
                  : '(ครบตามเป้าหมายแล้ว)'}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-4">
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${summary.progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
