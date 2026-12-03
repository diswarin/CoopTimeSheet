import { describe, expect, it } from 'vitest';
import { collectPortalNotices } from './discordNotify';

const student = {
  id: 'stu-1',
  fullName: 'Diswarin',
  studentCode: '010000001',
  major: 'วิทยาการคอมพิวเตอร์',
  company: 'Dislabs',
};

describe('discord notice text', () => {
  it('announces a new student, check-in, and check-out once each', () => {
    const created = collectPortalNotices(
      { students: [], entries: [] },
      { students: [student] }
    );
    expect(created.notices[0]).toContain('นักศึกษาใหม่');
    expect(created.notices[0]).toContain('010000001');
    expect(created.sheetStudentIds).toEqual(['stu-1']);

    const checkIn = collectPortalNotices(
      { students: [student], entries: [] },
      {
        entries: [
          {
            id: 'ent-1',
            studentId: 'stu-1',
            date: '2026-12-03',
            checkIn: '09:00',
            checkOut: '',
            channel: 'web',
            status: 'pending',
          },
        ],
      }
    );
    expect(checkIn.notices[0]).toContain('เข้างาน');
    expect(checkIn.notices[0]).toContain('09:00');

    const checkOut = collectPortalNotices(
      {
        students: [student],
        entries: [
          {
            id: 'ent-1',
            studentId: 'stu-1',
            date: '2026-12-03',
            checkIn: '09:00',
            checkOut: '',
            status: 'pending',
          },
        ],
      },
      {
        entries: [
          {
            id: 'ent-1',
            studentId: 'stu-1',
            date: '2026-12-03',
            checkIn: '09:00',
            checkOut: '17:00',
            totalHours: 7,
            activities: 'ทำระบบลงเวลา',
            channel: 'web',
            status: 'pending',
            updatedAt: new Date().toISOString(),
          },
        ],
      }
    );
    expect(checkOut.notices).toHaveLength(1);
    expect(checkOut.notices[0]).toContain('ออกงาน');
    expect(checkOut.notices[0]).toContain('ทำระบบลงเวลา');
  });

  it('does not announce accounts the first time they are stored', () => {
    const first = collectPortalNotices(
      { students: [], entries: [] },
      { accounts: [{ id: 'acc-1', role: 'supervisor', displayName: 'พี่เลี้ยง' }] }
    );
    expect(first.notices).toEqual([]);

    const next = collectPortalNotices(
      { students: [], entries: [], accounts: [] },
      { accounts: [{ id: 'acc-2', role: 'supervisor', displayName: 'พี่ใหม่', company: 'Dislabs' }] }
    );
    expect(next.notices[0]).toContain('พี่เลี้ยงใหม่');
  });
});
