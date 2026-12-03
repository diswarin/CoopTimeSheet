import { describe, expect, it } from 'vitest';
import { lineRecipients } from './lineNotify';

describe('LINE notification recipients', () => {
  const students = [
    { id: 'stu-1', lineUserId: 'U-student' },
    { id: 'stu-2', lineUserId: 'U-other' },
  ];
  const accounts = [
    { role: 'student', lineUserId: 'U-student' },
    { role: 'supervisor', lineUserId: 'U-mentor' },
    { role: 'superadmin', lineUserId: 'U-admin' },
  ];

  it('sends a student event to that student and the mentors only', () => {
    expect(
      lineRecipients({
        students,
        accounts,
        mentorLineIds: ['U-mentor', 'U-extra'],
        studentId: 'stu-1',
      })
    ).toEqual(['U-student', 'U-mentor', 'U-admin', 'U-extra']);
  });

  it('does not send the student a second copy when they already got the LINE reply', () => {
    expect(
      lineRecipients({
        students,
        accounts,
        mentorLineIds: ['U-mentor'],
        studentId: 'stu-1',
        exceptLineUserId: 'U-student',
      })
    ).toEqual(['U-mentor', 'U-admin']);
  });
});