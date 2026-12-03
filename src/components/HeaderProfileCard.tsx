import React, { useState, useEffect } from 'react';
import { Building2, Edit3, GraduationCap, Save, Target, User, UserCheck, X } from 'lucide-react';
import { StudentProfile } from '../types';

interface HeaderProfileCardProps {
  student: StudentProfile;
  editable: boolean;
  onUpdate: (updated: StudentProfile) => void;
}

export const HeaderProfileCard: React.FC<HeaderProfileCardProps> = ({
  student,
  editable,
  onUpdate,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<StudentProfile>(student);

  useEffect(() => {
    setDraft(student);
    setIsEditing(false);
  }, [student]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate({
      ...draft,
      targetHours: Math.max(1, Number(draft.targetHours) || 240),
      defaultLunchHours: Math.max(0, Number(draft.defaultLunchHours) || 0),
    });
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            ข้อมูลประกอบการบันทึก (ส่วนหัวเอกสาร)
          </h2>
          <p className="text-xs text-slate-500">
            ข้อมูลนี้จะแสดงในหัวแบบฟอร์มพิมพ์ส่งฝึกงานและไฟล์ Google Sheets
          </p>
        </div>
        {editable && !isEditing && (
          <button
            type="button"
            onClick={() => {
              setDraft(student);
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            แก้ไขข้อมูล
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ชื่อ-นามสกุล นักศึกษา
            </label>
            <input
              type="text"
              value={draft.fullName}
              onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              รหัสนักศึกษา
            </label>
            <input
              type="text"
              value={draft.studentCode}
              onChange={(e) => setDraft({ ...draft, studentCode: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              สาขาวิชา
            </label>
            <input
              type="text"
              value={draft.major}
              onChange={(e) => setDraft({ ...draft, major: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              สถานที่ฝึกงาน / หน่วยงาน
            </label>
            <input
              type="text"
              value={draft.company}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ชื่อผู้ควบคุมการฝึกงาน (พี่เลี้ยง)
            </label>
            <input
              type="text"
              value={draft.supervisorName}
              onChange={(e) => setDraft({ ...draft, supervisorName: e.target.value })}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                เป้าหมาย (ชม.)
              </label>
              <input
                type="number"
                min={1}
                value={draft.targetHours}
                onChange={(e) =>
                  setDraft({ ...draft, targetHours: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                พักเที่ยงปกติ (ชม.)
              </label>
              <input
                type="number"
                step={0.5}
                min={0}
                max={4}
                value={draft.defaultLunchHours}
                onChange={(e) =>
                  setDraft({ ...draft, defaultLunchHours: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="md:col-span-3 flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              ยกเลิก
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              บันทึกข้อมูล
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
            <User className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">ชื่อ-นามสกุล นักศึกษา</div>
              <div className="font-semibold text-slate-900">{student.fullName}</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
            <GraduationCap className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">รหัสนักศึกษา / สาขาวิชา</div>
              <div className="font-semibold text-slate-900">
                {student.studentCode} • {student.major}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
            <Building2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">สถานที่ฝึกงาน / หน่วยงาน</div>
              <div className="font-semibold text-slate-900">{student.company}</div>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50">
            <UserCheck className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
            <div>
              <div className="text-xs text-slate-500">ผู้ควบคุมการฝึกงาน (พี่เลี้ยง)</div>
              <div className="font-semibold text-slate-900">{student.supervisorName}</div>
              <div className="text-xs text-teal-700 mt-0.5 inline-flex items-center gap-1">
                <Target className="w-3 h-3" />
                เป้าหมาย {student.targetHours} ชม. (พัก {student.defaultLunchHours} ชม.)
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
