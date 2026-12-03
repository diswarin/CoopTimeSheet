<?php
require __DIR__ . '/../private/bot.php';
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  bot_json(['ok' => true]);
}
$db = bot_load();
$body = json_decode(bot_body(), true);
if (!is_array($body)) {
  $body = [];
}
$notices = [];
if (!empty($body['removedStudentIds']) && is_array($body['removedStudentIds'])) {
  $removed = array_fill_keys($body['removedStudentIds'], true);
  $db['students'] = array_values(array_filter(
    $db['students'],
    static fn ($student) => empty($removed[$student['id'] ?? ''])
  ));
  $db['entries'] = array_values(array_filter(
    $db['entries'],
    static fn ($entry) => empty($removed[$entry['studentId'] ?? ''])
  ));
  if (is_array($db['activeShifts'])) {
    foreach (array_keys($db['activeShifts']) as $studentId) {
      if (!empty($removed[(string) $studentId])) {
        unset($db['activeShifts'][$studentId]);
      }
    }
  }
}
$sheetStudentIds = [];
if (!empty($body['students']) && is_array($body['students'])) {
  $map = [];
  foreach ($db['students'] as $student) {
    $map[$student['id']] = $student;
  }
  foreach ($body['students'] as $student) {
    if (empty($student['id'])) {
      continue;
    }
    $prev = $map[$student['id']] ?? null;
    if (!$prev) {
      $notices[] = ['text' => "🆕 นักศึกษาใหม่\n👤 " . bot_person($student) . "\n🎓 " . ($student['major'] ?? 'ทั่วไป') . "\n🏢 " . ($student['company'] ?? ''), 'studentId' => $student['id']];
      $sheetStudentIds[$student['id']] = true;
    } else {
      if (empty($prev['lineUserId']) && !empty($student['lineUserId'])) {
        $notices[] = ['text' => "🔗 ผูกบัญชี LINE\n👤 " . bot_person($student), 'studentId' => $student['id']];
      }
      if (empty($prev['discordUserId']) && !empty($student['discordUserId'])) {
        $notices[] = ['text' => "🔗 ผูกบัญชี Discord\n👤 " . bot_person($student), 'studentId' => $student['id']];
      }
    }
    $prevLine = is_array($prev) ? trim((string) ($prev['lineUserId'] ?? '')) : '';
    $prevDiscord = is_array($prev) ? trim((string) ($prev['discordUserId'] ?? '')) : '';
    $map[$student['id']] = array_merge($prev ?? [], $student, [
      'lineUserId' => $prevLine !== '' ? $prevLine : ($student['lineUserId'] ?? null),
      'discordUserId' => $prevDiscord !== '' ? $prevDiscord : ($student['discordUserId'] ?? null),
    ]);
  }
  $db['students'] = array_values($map);
}
if (!empty($body['entries']) && is_array($body['entries'])) {
  $studentsById = [];
  foreach ($db['students'] as $student) {
    $studentsById[$student['id']] = $student;
  }
  $map = [];
  foreach ($db['entries'] as $entry) {
    $map[$entry['id']] = $entry;
  }
  foreach ($body['entries'] as $entry) {
    if (empty($entry['id'])) {
      continue;
    }
    $prev = $map[$entry['id']] ?? null;
    if (!$prev || (($entry['updatedAt'] ?? '') >= ($prev['updatedAt'] ?? ''))) {
      $changed = !$prev
        || ($prev['checkIn'] ?? '') !== ($entry['checkIn'] ?? '')
        || ($prev['checkOut'] ?? '') !== ($entry['checkOut'] ?? '')
        || ($prev['activities'] ?? '') !== ($entry['activities'] ?? '')
        || (string) ($prev['totalHours'] ?? '') !== (string) ($entry['totalHours'] ?? '')
        || ($prev['status'] ?? '') !== ($entry['status'] ?? '');
      $updatedAt = strtotime((string) ($entry['updatedAt'] ?? ''));
      $fresh = $updatedAt === false || $updatedAt >= time() - 1200;
      if ($changed && !empty($entry['studentId'])) {
        $sheetStudentIds[$entry['studentId']] = true;
      }
      if ($changed && $fresh && !empty($entry['studentId'])) {
        $student = $studentsById[$entry['studentId']] ?? ['fullName' => 'นักศึกษา', 'studentCode' => ''];
        $person = bot_person($student);
        $channel = ($entry['channel'] ?? '') === 'line' ? 'LINE' : ((($entry['channel'] ?? '') === 'discord') ? 'Discord' : 'Web Portal');
        $prevOut = (string) ($prev['checkOut'] ?? '');
        $nextOut = (string) ($entry['checkOut'] ?? '');
        $prevStatus = (string) ($prev['status'] ?? 'pending');
        $nextStatus = (string) ($entry['status'] ?? 'pending');
        $text = '';
        if (!$prev && $nextOut === '') {
          $text = "🟢 เข้างาน\n👤 {$person}\n📅 " . ($entry['date'] ?? '') . ' • ' . ($entry['checkIn'] ?? '') . " น.\n📡 {$channel}";
        } elseif (!$prev) {
          $text = "✅ บันทึกเวลา\n👤 {$person}\n📅 " . ($entry['date'] ?? '') . ' ' . ($entry['checkIn'] ?? '') . "–{$nextOut} • " . ($entry['totalHours'] ?? 0) . " ชม.\n📝 " . ($entry['activities'] ?? '') . "\n📡 {$channel}";
        } elseif ($prevOut === '' && $nextOut !== '') {
          $text = "🟡 ออกงาน\n👤 {$person}\n🕒 " . ($entry['checkIn'] ?? '') . "–{$nextOut} น. • " . ($entry['totalHours'] ?? 0) . " ชม.\n📝 " . ($entry['activities'] ?? '') . "\n📡 {$channel}";
        } elseif ($prevStatus !== $nextStatus && $nextStatus === 'approved') {
          $text = "✅ พี่เลี้ยงลงนาม\n👤 {$person}\n📅 " . ($entry['date'] ?? '') . ' ' . ($entry['checkIn'] ?? '') . "–{$nextOut}";
        } elseif ($prevStatus !== $nextStatus && $nextStatus === 'revision') {
          $note = trim((string) ($entry['supervisorNote'] ?? ''));
          $text = "🔁 ส่งกลับแก้ไข\n👤 {$person}\n📅 " . ($entry['date'] ?? '') . ($note !== '' ? "\n📝 {$note}" : '');
        }
        if ($text !== '') {
          $notices[] = ['text' => $text, 'studentId' => $entry['studentId']];
        }
      }
      $map[$entry['id']] = $entry;
    }
  }
  $db['entries'] = array_values($map);
}
$hadAccounts = array_key_exists('accounts', $db);
if (!empty($body['accounts']) && is_array($body['accounts'])) {
  $existing = [];
  foreach ($db['accounts'] ?? [] as $account) {
    if (!empty($account['id'])) {
      $existing[$account['id']] = $account;
    }
  }
  foreach ($body['accounts'] as $account) {
    if (empty($account['id']) || empty($account['displayName'])) {
      continue;
    }
    $previous = $existing[$account['id']] ?? [];
    $public = [
      'id' => $account['id'],
      'role' => $account['role'] ?? 'student',
      'displayName' => $account['displayName'],
      'company' => $account['company'] ?? '',
      'lineUserId' => !empty($previous['lineUserId']) ? $previous['lineUserId'] : ($account['lineUserId'] ?? null),
    ];
    if ($hadAccounts && $previous === [] && $public['role'] === 'supervisor') {
      $company = trim((string) $public['company']);
      $notices[] = ['text' => "🆕 พี่เลี้ยงใหม่\n👤 {$public['displayName']}" . ($company !== '' ? "\n🏢 {$company}" : ''), 'studentId' => null];
    }
    $existing[$public['id']] = $public;
  }
  $db['accounts'] = array_values($existing);
}
if (!empty($body['activeShifts']) && is_array($body['activeShifts'])) {
  $db['activeShifts'] = array_merge($db['activeShifts'], $body['activeShifts']);
}
if (!empty($body['sheetsWebAppUrl'])) {
  $db['sheetsWebAppUrl'] = trim((string) $body['sheetsWebAppUrl']);
}
bot_save($db);
foreach (array_slice($notices, 0, 8) as $notice) {
  bot_notify($db, (string) ($notice['text'] ?? ''), $notice['studentId'] ?? null);
}
foreach (array_keys($sheetStudentIds) as $studentId) {
  bot_push_sheets($db, (string) $studentId);
}
bot_json([
  'ok' => true,
  'students' => $db['students'],
  'entries' => $db['entries'],
  'activeShifts' => $db['activeShifts'],
  'sheetsWebAppUrl' => (string) ($db['sheetsWebAppUrl'] ?? ''),
]);
