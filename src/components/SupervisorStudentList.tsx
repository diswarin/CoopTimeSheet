import React from 'react';
import { CheckCircle2, Clock, GraduationCap, Trash2, Users } from 'lucide-react';
import { StudentProfile, TimeEntry } from '../types';
import { computeStudentSummary, formatHoursNumber } from '../utils/time';

export function isSampleStudent(student: StudentProfile): boolean {
  return student.id === 'stu-1' || student.id === 'stu-2';
}

interface SupervisorStudentListProps {
  students: StudentProfile[];
  allEntries: TimeEntry[];
  selectedStudentId: string;
  onSelectStudent: (studentId: string) => void;
  onDeleteSampleStudents?: () => void;
}

export const SupervisorStudentList: React.FC<SupervisorStudentListProps> = ({
  students,
  allEntries,
  selectedStudentId,
  onSelectStudent,
  onDeleteSampleStudents,
}) => {
  const sampleCount = students.filter(isSampleStudent).length;
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900">
              นักศึกษาฝึกงานในความดูแล ({students.length} คน)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            เลือกนักศึกษาเพื่อตรวจเวลาและลงนามรับรอง
          </p>
        </div>
        {onDeleteSampleStudents && sampleCount > 0 && (
          <button
            type="button"
            onClick={onDeleteSampleStudents}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            ลบนักศึกษาตัวอย่าง ({sampleCount})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {students.map((stu) => {
          const entries = allEntries.filter((e) => e.studentId === stu.id);
          const summary = computeStudentSummary(entries, stu.targetHours);
          const isActive = stu.id === selectedStudentId;

          return (
            <button
              key={stu.id}
              type="button"
              onClick={() => onSelectStudent(stu.id)}
              className={`text-left p-4 rounded-xl border transition cursor-pointer ${
                isActive
                  ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-500/20'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isActive ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">
                      {stu.fullName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {stu.studentCode} • {stu.major}
                    </div>
                  </div>
                </div>
                {summary.pendingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold shrink-0">
                    <Clock className="w-3 h-3" />
                    รอตรวจ {summary.pendingCount}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    ครบถ้วน
                  </span>
                )}
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600">
                    สะสม{' '}
                    <strong className="text-slate-900 font-mono-tabular">
                      {formatHoursNumber(summary.totalHours)}
                    </strong>{' '}
                    / {stu.targetHours} ชม.
                  </span>
                  <span className="font-semibold text-teal-700 font-mono-tabular">
                    {summary.rawProgressPercent.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full"
                    style={{ width: `${summary.progressPercent}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
