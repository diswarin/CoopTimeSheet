export function lineRecipients(input: {
  students: { id: string; lineUserId?: string }[];
  accounts?: { role?: string; lineUserId?: string }[];
  mentorLineIds?: string[];
  studentId?: string | null;
  exceptLineUserId?: string | null;
}): string[] {
  const ids: string[] = [];
  if (input.studentId) {
    const student = input.students.find((item) => item.id === input.studentId);
    if (student?.lineUserId) ids.push(student.lineUserId);
  }
  for (const account of input.accounts ?? []) {
    if (
      (account.role === 'supervisor' || account.role === 'superadmin') &&
      account.lineUserId
    ) {
      ids.push(account.lineUserId);
    }
  }
  for (const id of input.mentorLineIds ?? []) {
    if (id) ids.push(id);
  }
  return [...new Set(ids.filter((id) => id && id !== input.exceptLineUserId))];
}

export async function pushLine(userIds: string[], text: string): Promise<void> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN || '';
  const content = text.trim();
  if (!token || !content || userIds.length === 0) return;
  await Promise.all(
    userIds.map((userId) =>
      fetch('https://api.line.me/v2/bot/message/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          to: userId,
          messages: [{ type: 'text', text: content.slice(0, 5000) }],
        }),
      }).catch(() => undefined)
    )
  );
}
