import { describe, expect, it } from 'vitest';
import {
  addMissingSheetStudents,
  dedupePortalState,
  mergePortalState,
  shiftMap,
  studentFromSheetRow,
} from './portalSync';
import { StudentProfile, TimeEntry } from '../types';

const localStudent: StudentProfile = {
  id: 'stu-local',
  fullName: 'นักศึกษาในเครื่อง',
  studentCode: '111',
  major: 'ทั่วไป',
  company: 'บริษัท',
  supervisorName: 'พี่เลี้ยง',
  targetHours: 240,
  defaultLunchHours: 1,
};

const remoteStudent: StudentProfile = {
  id: 'stu-remote',
  fullName: 'นักศึกษาจากเซิร์ฟเวอร์',
  studentCode: '222',
  major: 'ทั่วไป',
  company: 'บริษัท',
  supervisorName: 'พี่เลี้ยง',
  targetHours: 240,
  defaultLunchHours: 1,
};

const older: TimeEntry = {
  id: 'ent-1',
  studentId: 'stu-remote',
  date: '2026-12-01',
  checkIn: '08:30',
  checkOut: '17:00',
  lunchHours: 1,
  totalHours: 7.5,
  activities: 'งานเดิม',
  channel: 'web',
  status: 'pending',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('mergePortalState', () => {
  it('keeps local students and adds students saved on the server', () => {
    const merged = mergePortalState(
      { students: [localStudent], entries: [], activeShifts: {} },
      { students: [remoteStudent], entries: [], activeShifts: {} }
    );
    expect(merged.students.map((student) => student.id)).toEqual(['stu-local', 'stu-remote']);
  });

  it('keeps the newer timesheet row when both sides have the same id', () => {
    const newer = { ...older, activities: 'งานใหม่', updatedAt: '2026-12-02T00:00:00.000Z' };
    const merged = mergePortalState(
      { students: [], entries: [older], activeShifts: {} },
      { students: [], entries: [newer], activeShifts: {} }
    );
    expect(merged.entries[0]?.activities).toBe('งานใหม่');
  });

  it('treats a PHP empty shift list as no shifts', () => {
    expect(shiftMap([])).toEqual({});
  });

  it('adds a sheet student the portal does not already have', () => {
    const sheetStudent = studentFromSheetRow({
      studentCode: 65011024,
      fullName: 'นายธนากร ศรีสุข',
      major: 'วิทยาการคอมพิวเตอร์',
      company: 'บริษัท',
      supervisorName: 'พี่เลี้ยง',
      targetHours: 240,
    });
    expect(sheetStudent?.id).toBe('stu-65011024');
    const merged = addMissingSheetStudents(
      { students: [localStudent], entries: [], activeShifts: {} },
      {
        students: sheetStudent ? [sheetStudent] : [],
        entries: [
          {
            ...older,
            id: 'sheet-stu-65011024-0',
            studentId: 'stu-65011024',
          },
        ],
        activeShifts: {},
      }
    );
    expect(merged.students.map((student) => student.studentCode)).toEqual(['111', '65011024']);
    expect(merged.entries).toHaveLength(1);
  });

  it('treats 010000001 and 10000001 as the same student', () => {
    const registered: StudentProfile = {
      ...localStudent,
      id: 'stu-1796285651233',
      fullName: 'Diswarin',
      studentCode: '010000001',
    };
    const fromSheet = studentFromSheetRow({
      studentCode: 10000001,
      fullName: 'Diswarin',
      major: 'วิทยาการคอมพิวเตอร์',
    });
    const added = addMissingSheetStudents(
      { students: [registered], entries: [], activeShifts: {} },
      { students: fromSheet ? [fromSheet] : [], entries: [], activeShifts: {} }
    );
    expect(added.students).toHaveLength(1);
    const deduped = dedupePortalState({
      students: [registered, fromSheet!],
      entries: [],
      activeShifts: {},
    });
    expect(deduped.snapshot.students.map((student) => student.studentCode)).toEqual(['010000001']);
    expect(deduped.removedStudentIds).toEqual(['stu-10000001']);
  });
});
