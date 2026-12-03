import { describe, expect, it } from 'vitest';
import { TimeEntry } from '../types';
import {
  calculateWorkHours,
  computeStudentSummary,
  parseTimeToMinutes,
  validateTimeEntry,
} from './time';

describe('time utilities', () => {
  it('parses valid HH:mm strings and rejects invalid ones', () => {
    expect(parseTimeToMinutes('08:30')).toBe(510);
    expect(parseTimeToMinutes('17:30')).toBe(1050);
    expect(parseTimeToMinutes('24:00')).toBeNull();
    expect(parseTimeToMinutes('invalid')).toBeNull();
  });

  it('calculates net working hours minus lunch break', () => {
    expect(calculateWorkHours('08:30', '17:30', 1)).toBe(8);
    expect(calculateWorkHours('08:45', '18:00', 1)).toBe(8.25);
    expect(calculateWorkHours('09:00', '12:00', 0)).toBe(3);
    expect(calculateWorkHours('17:30', '08:30', 1)).toBe(0);
    expect(calculateWorkHours('09:00', '09:30', 1)).toBe(0);
  });

  it('validates entry fields in Thai', () => {
    expect(
      validateTimeEntry('2026-12-01', '08:30', '17:30', 1, 'พัฒนา API')
    ).toBeNull();
    expect(
      validateTimeEntry('2026-12-01', '18:00', '17:30', 1, 'พัฒนา API')
    ).toBe('เวลาเลิกงานต้องมากกว่าเวลาเข้างาน');
    expect(
      validateTimeEntry('2026-12-01', '08:30', '17:30', 1, '   ')
    ).toBe('กรุณากรอกงานที่ปฏิบัติ / รายละเอียดกิจกรรม');
  });

  it('computes accurate summary metrics across entries and unique days', () => {
    const entries: TimeEntry[] = [
      {
        id: '1',
        studentId: 'stu-1',
        date: '2026-11-25',
        checkIn: '08:30',
        checkOut: '17:30',
        lunchHours: 1,
        totalHours: 8,
        activities: 'A',
        channel: 'web',
        status: 'approved',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '2',
        studentId: 'stu-1',
        date: '2026-11-25',
        checkIn: '18:00',
        checkOut: '20:00',
        lunchHours: 0,
        totalHours: 2,
        activities: 'B',
        channel: 'line',
        status: 'pending',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '3',
        studentId: 'stu-1',
        date: '2026-11-26',
        checkIn: '08:30',
        checkOut: '17:30',
        lunchHours: 1,
        totalHours: 8,
        activities: 'C',
        channel: 'discord',
        status: 'revision',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const summary = computeStudentSummary(entries, 100);
    expect(summary.totalHours).toBe(18);
    expect(summary.approvedHours).toBe(8);
    expect(summary.pendingHours).toBe(2);
    expect(summary.workingDays).toBe(2);
    expect(summary.progressPercent).toBe(18);
    expect(summary.remainingHours).toBe(82);
    expect(summary.approvedCount).toBe(1);
    expect(summary.pendingCount).toBe(1);
    expect(summary.revisionCount).toBe(1);
  });
});
