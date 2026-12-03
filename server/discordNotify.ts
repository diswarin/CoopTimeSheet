export interface NoticeStudent {
  id: string;
  fullName?: string;
  studentCode?: string;
  major?: string;
  company?: string;
  lineUserId?: string;
  discordUserId?: string;
}

export interface NoticeEntry {
  id: string;
  studentId?: string;
  date?: string;
  checkIn?: string;
  checkOut?: string;
  totalHours?: number;
  activities?: string;
  channel?: string;
  status?: string;
  supervisorNote?: string;
  updatedAt?: string;
}

export interface NoticeAccount {
  id: string;
  role?: string;
  displayName?: string;
  company?: string;
}

export interface NoticeDatabase {
  students: NoticeStudent[];
  entries: NoticeEntry[];
  accounts?: NoticeAccount[];
}

function person(student: NoticeStudent | undefined): string {
  const name = student?.fullName || 'นักศึกษา';
  const code = student?.studentCode?.trim();
  return code ? `${name} (${code})` : name;
}

function isFresh(updatedAt: string | undefined): boolean {
  if (!updatedAt) return true;
  const time = Date.parse(updatedAt);
  if (Number.isNaN(time)) return true;
  return Date.now() - time < 20 * 60 * 1000;
}

function channelLabel(channel: string | undefined): string {
  if (channel === 'line') return 'LINE';
  if (channel === 'discord') return 'Discord';
  return 'Web Portal';
}

export function collectPortalNotices(
  prev: NoticeDatabase,
  body: {
    students?: NoticeStudent[];
    entries?: NoticeEntry[];
    accounts?: NoticeAccount[];
  }
): { notices: string[]; sheetStudentIds: string[]; lineStudentIds: (string | null)[] } {
  const notices: string[] = [];
  const lineStudentIds: (string | null)[] = [];
  const addNotice = (text: string, studentId: string | null = null) => {
    notices.push(text);
    lineStudentIds.push(studentId);
  };
  const sheetStudentIds = new Set<string>();
  const students = new Map(prev.students.map((student) => [student.id, student]));

  for (const student of body.students ?? []) {
    if (!student?.id) continue;
    const existing = students.get(student.id);
    if (!existing) {
      addNotice(
        `🆕 นักศึกษาใหม่\n👤 ${person(student)}\n🎓 ${student.major || 'ทั่วไป'}\n🏢 ${student.company || ''}`,
        student.id
      );
      sheetStudentIds.add(student.id);
    } else {
      if (!existing.lineUserId && student.lineUserId) {
        addNotice(`🔗 ผูกบัญชี LINE\n👤 ${person(student)}`, student.id);
      }
      if (!existing.discordUserId && student.discordUserId) {
        addNotice(`🔗 ผูกบัญชี Discord\n👤 ${person(student)}`, student.id);
      }
    }
    students.set(student.id, { ...existing, ...student });
  }

  const entries = new Map(prev.entries.map((entry) => [entry.id, entry]));
  for (const entry of body.entries ?? []) {
    if (!entry?.id) continue;
    const existing = entries.get(entry.id);
    if (existing && (entry.updatedAt || '') < (existing.updatedAt || '')) continue;
    const changed =
      !existing ||
      (existing.checkIn || '') !== (entry.checkIn || '') ||
      (existing.checkOut || '') !== (entry.checkOut || '') ||
      (existing.activities || '') !== (entry.activities || '') ||
      String(existing.totalHours ?? '') !== String(entry.totalHours ?? '') ||
      (existing.status || '') !== (entry.status || '');
    if (changed && entry.studentId) {
      sheetStudentIds.add(entry.studentId);
    }
    if (changed && entry.studentId && isFresh(entry.updatedAt)) {
      const who = person(students.get(entry.studentId));
      const via = channelLabel(entry.channel);
      const prevOut = existing?.checkOut || '';
      const nextOut = entry.checkOut || '';
      const prevStatus = existing?.status || 'pending';
      const nextStatus = entry.status || 'pending';
      if (!existing && !nextOut) {
        addNotice(`🟢 เข้างาน\n👤 ${who}\n📅 ${entry.date || ''} • ${entry.checkIn || ''} น.\n📡 ${via}`, entry.studentId);
      } else if (!existing) {
        addNotice(
          `✅ บันทึกเวลา\n👤 ${who}\n📅 ${entry.date || ''} ${entry.checkIn || ''}–${nextOut} • ${entry.totalHours ?? 0} ชม.\n📝 ${entry.activities || ''}\n📡 ${via}`,
          entry.studentId
        );
      } else if (!prevOut && nextOut) {
        addNotice(
          `🟡 ออกงาน\n👤 ${who}\n🕒 ${entry.checkIn || ''}–${nextOut} น. • ${entry.totalHours ?? 0} ชม.\n📝 ${entry.activities || ''}\n📡 ${via}`,
          entry.studentId
        );
      } else if (prevStatus !== nextStatus && nextStatus === 'approved') {
        addNotice(`✅ พี่เลี้ยงลงนาม\n👤 ${who}\n📅 ${entry.date || ''} ${entry.checkIn || ''}–${nextOut}`, entry.studentId);
      } else if (prevStatus !== nextStatus && nextStatus === 'revision') {
        const note = entry.supervisorNote?.trim();
        addNotice(`🔁 ส่งกลับแก้ไข\n👤 ${who}\n📅 ${entry.date || ''}${note ? `\n📝 ${note}` : ''}`, entry.studentId);
      }
    }
  }

  const hadAccounts = Array.isArray(prev.accounts);
  const known = new Set((prev.accounts ?? []).map((account) => account.id));
  for (const account of body.accounts ?? []) {
    if (!account?.id || !account.displayName) continue;
    if (hadAccounts && !known.has(account.id) && account.role === 'supervisor') {
      const company = account.company?.trim();
      addNotice(`🆕 พี่เลี้ยงใหม่\n👤 ${account.displayName}${company ? `\n🏢 ${company}` : ''}`);
    }
  }

  return {
    notices: notices.slice(0, 8),
    lineStudentIds: lineStudentIds.slice(0, 8),
    sheetStudentIds: [...sheetStudentIds],
  };
}

export async function notifyDiscord(text: string): Promise<void> {
  const token = process.env.DISCORD_BOT_TOKEN || '';
  const channelId = process.env.DISCORD_CHANNEL_ID || '';
  const content = text.trim();
  if (!token || !channelId || !content) return;
  await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bot ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content: content.slice(0, 1800) }),
  }).catch(() => undefined);
}
