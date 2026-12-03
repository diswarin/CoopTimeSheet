<?php

function bot_config(): array {
  $path = __DIR__ . '/secrets.php';
  if (!is_file($path)) {
    return [];
  }
  $config = include $path;
  return is_array($config) ? $config : [];
}

function bot_json($payload, int $status = 200): void {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  header('Access-Control-Allow-Origin: *');
  header('Access-Control-Allow-Headers: Content-Type');
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

function bot_body(): string {
  return file_get_contents('php://input') ?: '';
}

function bot_header(string $name): string {
  $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
  if (!empty($_SERVER[$serverKey])) {
    return (string) $_SERVER[$serverKey];
  }
  if (function_exists('getallheaders')) {
    foreach (getallheaders() as $key => $value) {
      if (strcasecmp((string) $key, $name) === 0) {
        return (string) $value;
      }
    }
  }
  return '';
}

function bot_db_path(): string {
  return __DIR__ . '/db.json';
}

function bot_seed(): array {
  return [
    'students' => [
      [
        'id' => 'stu-1',
        'fullName' => 'นายธนากร ศรีสุข',
        'studentCode' => '65011024',
        'major' => 'วิทยาการคอมพิวเตอร์',
        'company' => 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
        'supervisorName' => 'คุณกิตติพงษ์ ใจดี (Senior Software Engineer)',
        'targetHours' => 240,
        'defaultLunchHours' => 1,
      ],
      [
        'id' => 'stu-2',
        'fullName' => 'นางสาวพิมพ์ชนก วัฒนา',
        'studentCode' => '65011089',
        'major' => 'เทคโนโลยีสารสนเทศ',
        'company' => 'บริษัท เทคอินโนเวชั่น ไทยแลนด์ จำกัด',
        'supervisorName' => 'คุณกิตติพงษ์ ใจดี (Senior Software Engineer)',
        'targetHours' => 320,
        'defaultLunchHours' => 1,
      ],
    ],
    'entries' => [],
    'activeShifts' => [],
    'sheetsWebAppUrl' => bot_config()['sheetsUrl'] ?? '',
  ];
}

function bot_load(): array {
  $path = bot_db_path();
  if (!is_file($path)) {
    $seed = bot_seed();
    bot_save($seed);
    return $seed;
  }
  $raw = file_get_contents($path);
  $data = json_decode($raw ?: '', true);
  if (!is_array($data)) {
    return bot_seed();
  }
  $data['students'] = $data['students'] ?? [];
  $data['entries'] = $data['entries'] ?? [];
  $data['activeShifts'] = $data['activeShifts'] ?? [];
  $data['sheetsWebAppUrl'] = $data['sheetsWebAppUrl'] ?? (bot_config()['sheetsUrl'] ?? '');
  $data['mentorLineIds'] = is_array($data['mentorLineIds'] ?? null) ? $data['mentorLineIds'] : [];
  return $data;
}

function bot_save(array $db): void {
  $path = bot_db_path();
  $fh = fopen($path, 'c+');
  if ($fh === false) {
    return;
  }
  flock($fh, LOCK_EX);
  ftruncate($fh, 0);
  rewind($fh);
  fwrite($fh, json_encode($db, JSON_UNESCAPED_UNICODE));
  fflush($fh);
  flock($fh, LOCK_UN);
  fclose($fh);
}

function bot_hours(string $in, string $out, float $lunch): float {
  $start = bot_minutes($in);
  $end = bot_minutes($out);
  if ($start === null || $end === null || $end <= $start) {
    return 0;
  }
  $raw = ($end - $start) / 60 - max(0, $lunch);
  if ($raw <= 0) {
    return 0;
  }
  return round($raw * 100) / 100;
}

function bot_minutes(string $hhmm): ?int {
  if (!preg_match('/^(\d{1,2}):(\d{2})$/', $hhmm, $m)) {
    return null;
  }
  $h = (int) $m[1];
  $min = (int) $m[2];
  if ($h > 23 || $min > 59) {
    return null;
  }
  return $h * 60 + $min;
}

function bot_now(): DateTimeImmutable {
  return new DateTimeImmutable('now', new DateTimeZone('Asia/Bangkok'));
}

function bot_find_student(array $db, string $channel, string $userId): ?array {
  $key = $channel === 'line' ? 'lineUserId' : 'discordUserId';
  foreach ($db['students'] as $student) {
    if (($student[$key] ?? '') === $userId) {
      return $student;
    }
  }
  return null;
}

function bot_summary(array $db, array $student): array {
  $total = 0;
  $approved = 0;
  $pending = 0;
  $days = [];
  foreach ($db['entries'] as $entry) {
    if (($entry['studentId'] ?? '') !== $student['id']) {
      continue;
    }
    if (empty($entry['checkOut'])) {
      continue;
    }
    $hours = (float) ($entry['totalHours'] ?? 0);
    $total += $hours;
    if (($entry['status'] ?? '') === 'approved') {
      $approved += $hours;
    } else {
      $pending += $hours;
    }
    $days[$entry['date'] ?? ''] = true;
  }
  $target = (float) ($student['targetHours'] ?? 0);
  $percent = $target > 0 ? round(($total / $target) * 1000) / 10 : 0;
  return [
    'total' => round($total * 100) / 100,
    'approved' => round($approved * 100) / 100,
    'pending' => round($pending * 100) / 100,
    'days' => count(array_filter(array_keys($days))),
    'percent' => $percent,
  ];
}

function bot_command(array &$db, string $channel, string $userId, string $text): array {
  $label = $channel === 'line' ? 'LINE OA' : 'Discord';
  $text = trim($text);
  $now = bot_now();
  $today = $now->format('Y-m-d');
  $hhmm = $now->format('H:i');

  if ($text === '' || preg_match('/^(help|ช่วยเหลือ|\?|คำสั่ง)$/iu', $text)) {
    return ['ok' => true, 'mutated' => false, 'replyText' => "📌 คำสั่งลงเวลาฝึกงาน\n• ผูกบัญชี <รหัสนักศึกษา>\n• ผูกพี่เลี้ยง\n• เข้างาน\n• ออกงาน [พักชม.] <งาน>\n• ลงเวลา 08:30-17:30 [พักชม.] <งาน>\n• สรุป"];
  }
  if (preg_match('/^(status|สรุป|ยอดชั่วโมง|progress)$/iu', $text)) {
    $text = 'สรุป';
  }

  if (preg_match('/^(?:ผูกบัญชี|link)\s+(\S+)/iu', $text, $m)) {
    $code = $m[1];
    foreach ($db['students'] as &$student) {
      if (strcasecmp((string) $student['studentCode'], $code) === 0) {
        if ($channel === 'line') {
          $student['lineUserId'] = $userId;
        } else {
          $student['discordUserId'] = $userId;
        }
        bot_notify($db, "🔗 ผูกบัญชี {$label}\n👤 " . bot_person($student), $student['id'], $channel === 'line' ? $userId : null);
        return [
          'ok' => true,
          'mutated' => true,
          'studentId' => $student['id'],
          'replyText' => "✅ ผูกบัญชี {$label} กับ {$student['fullName']} (รหัส {$student['studentCode']}) เรียบร้อยแล้ว\nพิมพ์ \"เข้างาน\" เพื่อเริ่มลงเวลา",
        ];
      }
    }
    unset($student);
    return ['ok' => false, 'mutated' => false, 'replyText' => "❌ ไม่พบรหัสนักศึกษา \"{$code}\" กรุณาซิงค์จาก Web Portal ก่อน"];
  }

  if (preg_match('/^(?:ผูกพี่เลี้ยง|mentor)$/iu', $text)) {
    if ($channel !== 'line') {
      return ['ok' => false, 'mutated' => false, 'replyText' => 'คำสั่งผูกพี่เลี้ยงใช้ใน LINE Official Account'];
    }
    $mentorIds = is_array($db['mentorLineIds'] ?? null) ? $db['mentorLineIds'] : [];
    if (!in_array($userId, $mentorIds, true)) {
      $mentorIds[] = $userId;
    }
    $db['mentorLineIds'] = array_values(array_unique($mentorIds));
    foreach ($db['accounts'] ?? [] as &$account) {
      $role = (string) ($account['role'] ?? '');
      if (($role === 'supervisor' || $role === 'superadmin') && empty($account['lineUserId'])) {
        $account['lineUserId'] = $userId;
        break;
      }
    }
    unset($account);
    bot_notify($db, "🔗 พี่เลี้ยงเชื่อม LINE สำหรับรับการแจ้งเตือนแล้ว", null, $userId);
    return ['ok' => true, 'mutated' => true, 'replyText' => "✅ ผูกพี่เลี้ยงแล้ว\nจะได้รับการแจ้งเตือนเมื่อนักศึกษาเข้างาน ออกงาน สมัครใหม่ หรือมีการลงนาม"];
  }

  $student = bot_find_student($db, $channel, $userId);
  if (!$student) {
    return ['ok' => false, 'mutated' => false, 'replyText' => "👋 บัญชีนี้ยังไม่ได้เชื่อม\nนักศึกษาพิมพ์: ผูกบัญชี <รหัสนักศึกษา>\nพี่เลี้ยงพิมพ์: ผูกพี่เลี้ยง"];
  }

  if (preg_match('/^(?:เข้างาน|checkin|in)(?:\s+(\d{1,2}:\d{2}))?$/iu', $text, $m)) {
    if (isset($db['activeShifts'][$student['id']])) {
      $cur = $db['activeShifts'][$student['id']];
      return ['ok' => false, 'mutated' => false, 'studentId' => $student['id'], 'replyText' => "⏱️ เข้างานไว้แล้วเมื่อ {$cur['checkIn']} น."];
    }
    $checkIn = isset($m[1]) && $m[1] !== '' ? str_pad($m[1], 5, '0', STR_PAD_LEFT) : $hhmm;
    $entry = bot_entry($student['id'], $today, $checkIn, '', (float) ($student['defaultLunchHours'] ?? 1), 0, 'เข้างานแล้ว', $channel);
    $db['entries'][] = $entry;
    $db['activeShifts'][$student['id']] = [
      'studentId' => $student['id'],
      'date' => $today,
      'checkIn' => $checkIn,
      'channel' => $channel,
      'entryId' => $entry['id'],
    ];
    bot_push_sheets($db, $student['id']);
    bot_notify($db, "🟢 เข้างาน\n👤 " . bot_person($student) . "\n📅 {$today} • {$checkIn} น.\n📡 {$label}", $student['id'], $channel === 'line' ? $userId : null);
    return ['ok' => true, 'mutated' => true, 'studentId' => $student['id'], 'replyText' => "🟢 ลงเวลาเข้างานผ่าน {$label} สำเร็จ\n👤 {$student['fullName']}\n📅 {$today}\n🕒 {$checkIn} น."];
  }

  if (preg_match('/^(?:ออกงาน|checkout|out)(?:\s+([\s\S]+))?$/iu', $text, $m)) {
    if (!isset($db['activeShifts'][$student['id']])) {
      return ['ok' => false, 'mutated' => false, 'studentId' => $student['id'], 'replyText' => "⚠️ ยังไม่มีการลงเวลาเข้างาน\nพิมพ์ \"เข้างาน\" หรือ \"ลงเวลา 08:30-17:30 1 รายละเอียดงาน\""];
    }
    $shift = $db['activeShifts'][$student['id']];
    $rest = trim($m[1] ?? '');
    $lunch = (float) ($student['defaultLunchHours'] ?? 1);
    $activities = 'ปฏิบัติงานฝึกงานประจำวัน';
    if ($rest !== '') {
      $tokens = preg_split('/\s+/', $rest);
      if (count($tokens) >= 2 && preg_match('/^\d+(?:\.\d+)?$/', $tokens[0]) && (float) $tokens[0] <= 8) {
        $lunch = (float) $tokens[0];
        array_shift($tokens);
      }
      $joined = trim(implode(' ', $tokens));
      if ($joined !== '') {
        $activities = $joined;
      }
    }
    $checkOut = $hhmm;
    $net = bot_hours($shift['checkIn'], $checkOut, $lunch);
    $entry = bot_entry($student['id'], $shift['date'], $shift['checkIn'], $checkOut, $lunch, $net, $activities, $channel);
    if (!empty($shift['entryId'])) {
      $entry['id'] = $shift['entryId'];
      $replaced = false;
      foreach ($db['entries'] as $index => $existing) {
        if (($existing['id'] ?? '') === $shift['entryId']) {
          $entry['createdAt'] = $existing['createdAt'] ?? $entry['createdAt'];
          $db['entries'][$index] = $entry;
          $replaced = true;
          break;
        }
      }
      if (!$replaced) {
        $db['entries'][] = $entry;
      }
    } else {
      $db['entries'][] = $entry;
    }
    unset($db['activeShifts'][$student['id']]);
    bot_push_sheets($db, $student['id']);
    bot_notify($db, "🟡 ออกงาน\n👤 " . bot_person($student) . "\n🕒 {$shift['checkIn']}–{$checkOut} น. • {$net} ชม.\n📝 {$activities}\n📡 {$label}", $student['id'], $channel === 'line' ? $userId : null);
    $sum = bot_summary($db, $student);
    return ['ok' => true, 'mutated' => true, 'studentId' => $student['id'], 'replyText' => "🟡 ลงเวลาออกงานผ่าน {$label} สำเร็จ\n🕒 {$shift['checkIn']} - {$checkOut} น.\n⏱️ {$net} ชม.\n📝 {$activities}\n📊 สะสม {$sum['total']} / {$student['targetHours']} ชม."];
  }

  if (preg_match('/^(?:ลงเวลา|log)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})(?:\s+([\s\S]+))?$/iu', $text, $m)) {
    $checkIn = str_pad($m[1], 5, '0', STR_PAD_LEFT);
    $checkOut = str_pad($m[2], 5, '0', STR_PAD_LEFT);
    $rest = trim($m[3] ?? '');
    $lunch = (float) ($student['defaultLunchHours'] ?? 1);
    $activities = 'ปฏิบัติงานฝึกงานประจำวัน';
    if ($rest !== '') {
      $tokens = preg_split('/\s+/', $rest);
      if (count($tokens) >= 2 && preg_match('/^\d+(?:\.\d+)?$/', $tokens[0]) && (float) $tokens[0] <= 8) {
        $lunch = (float) $tokens[0];
        array_shift($tokens);
      }
      $joined = trim(implode(' ', $tokens));
      if ($joined !== '') {
        $activities = $joined;
      }
    }
    $net = bot_hours($checkIn, $checkOut, $lunch);
    if ($net <= 0) {
      return ['ok' => false, 'mutated' => false, 'studentId' => $student['id'], 'replyText' => '❌ เวลาออกงานต้องหลังเวลาเข้างาน'];
    }
    $db['entries'][] = bot_entry($student['id'], $today, $checkIn, $checkOut, $lunch, $net, $activities, $channel);
    bot_push_sheets($db, $student['id']);
    bot_notify($db, "✅ บันทึกเวลา\n👤 " . bot_person($student) . "\n📅 {$today} {$checkIn}–{$checkOut} • {$net} ชม.\n📝 {$activities}\n📡 {$label}", $student['id'], $channel === 'line' ? $userId : null);
    $sum = bot_summary($db, $student);
    return ['ok' => true, 'mutated' => true, 'studentId' => $student['id'], 'replyText' => "✅ บันทึกเวลาผ่าน {$label} สำเร็จ\n📅 {$today} {$checkIn}-{$checkOut}\n⏱️ {$net} ชม.\n📝 {$activities}\n📊 สะสม {$sum['total']} / {$student['targetHours']} ชม."];
  }

  if ($text === 'สรุป') {
    $sum = bot_summary($db, $student);
    $active = $db['activeShifts'][$student['id']] ?? null;
    $state = $active ? "🟢 กำลังปฏิบัติงาน (เข้า {$active['checkIn']} น.)" : '⚪ ยังไม่ได้ลงเวลาเข้างาน';
    return ['ok' => true, 'mutated' => false, 'studentId' => $student['id'], 'replyText' => "📊 สรุปการฝึกงาน ({$student['fullName']})\n• สะสม {$sum['total']} / {$student['targetHours']} ชม. ({$sum['percent']}%)\n• อนุมัติ {$sum['approved']} ชม. | รอลงนาม {$sum['pending']} ชม.\n• {$sum['days']} วัน\n{$state}"];
  }

  return ['ok' => false, 'mutated' => false, 'studentId' => $student['id'], 'replyText' => "ไม่เข้าใจคำสั่ง \"{$text}\"\nพิมพ์ \"ช่วยเหลือ\" เพื่อดูคำสั่ง"];
}

function bot_entry(string $studentId, string $date, string $in, string $out, float $lunch, float $hours, string $activities, string $channel): array {
  $now = gmdate('c');
  return [
    'id' => 'ent-' . str_replace('.', '', (string) microtime(true)),
    'studentId' => $studentId,
    'date' => $date,
    'checkIn' => $in,
    'checkOut' => $out,
    'lunchHours' => $lunch,
    'totalHours' => $hours,
    'activities' => $activities,
    'channel' => $channel,
    'status' => 'pending',
    'createdAt' => $now,
    'updatedAt' => $now,
  ];
}

function bot_person(array $student): string {
  $name = (string) ($student['fullName'] ?? 'นักศึกษา');
  $code = trim((string) ($student['studentCode'] ?? ''));
  return $code !== '' ? "{$name} ({$code})" : $name;
}

function bot_line_targets(array $db, ?string $studentId, ?string $exceptLineUserId): array {
  $ids = [];
  if ($studentId) {
    foreach ($db['students'] as $student) {
      if (($student['id'] ?? '') === $studentId && !empty($student['lineUserId'])) {
        $ids[] = (string) $student['lineUserId'];
      }
    }
  }
  foreach ($db['accounts'] ?? [] as $account) {
    $role = (string) ($account['role'] ?? '');
    if (($role === 'supervisor' || $role === 'superadmin') && !empty($account['lineUserId'])) {
      $ids[] = (string) $account['lineUserId'];
    }
  }
  foreach ($db['mentorLineIds'] ?? [] as $id) {
    if (is_string($id) && $id !== '') {
      $ids[] = $id;
    }
  }
  if ($exceptLineUserId) {
    $ids = array_values(array_filter($ids, static fn ($id) => $id !== $exceptLineUserId));
  }
  return array_values(array_unique($ids));
}

function bot_line_push(array $userIds, string $text): void {
  $text = trim($text);
  $userIds = array_values(array_unique(array_filter(array_map('strval', $userIds))));
  if ($text === '' || $userIds === []) {
    return;
  }
  $token = trim((string) (bot_config()['lineToken'] ?? ''));
  if ($token === '') {
    return;
  }
  foreach ($userIds as $userId) {
    $ch = curl_init('https://api.line.me/v2/bot/message/push');
    curl_setopt_array($ch, [
      CURLOPT_POST => true,
      CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $token,
      ],
      CURLOPT_POSTFIELDS => json_encode([
        'to' => $userId,
        'messages' => [['type' => 'text', 'text' => $text]],
      ], JSON_UNESCAPED_UNICODE),
      CURLOPT_RETURNTRANSFER => true,
      CURLOPT_TIMEOUT => 8,
    ]);
    curl_exec($ch);
    curl_close($ch);
  }
}

function bot_notify(array $db, string $text, ?string $studentId = null, ?string $exceptLineUserId = null): void {
  bot_discord_notify($text);
  bot_line_push(bot_line_targets($db, $studentId, $exceptLineUserId), $text);
}

function bot_discord_notify(string $text): void {
  $text = trim($text);
  if ($text === '') {
    return;
  }
  $config = bot_config();
  $token = trim((string) ($config['discordBotToken'] ?? ''));
  $channel = trim((string) ($config['discordChannelId'] ?? ''));
  if ($token === '' || $channel === '') {
    return;
  }
  $ch = curl_init('https://discord.com/api/v10/channels/' . rawurlencode($channel) . '/messages');
  curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
      'Authorization: Bot ' . $token,
      'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS => json_encode(['content' => $text], JSON_UNESCAPED_UNICODE),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 8,
  ]);
  curl_exec($ch);
  curl_close($ch);
}

function bot_push_sheets(array $db, string $studentId): void {
  $url = trim((string) ($db['sheetsWebAppUrl'] ?? ''));
  if ($url === '') {
    return;
  }
  $student = null;
  foreach ($db['students'] as $item) {
    if ($item['id'] === $studentId) {
      $student = $item;
      break;
    }
  }
  if (!$student) {
    return;
  }
  $entries = array_values(array_filter($db['entries'], function ($entry) use ($studentId) {
    return ($entry['studentId'] ?? '') === $studentId;
  }));
  $ch = curl_init($url);
  curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => ['Content-Type: text/plain;charset=utf-8'],
    CURLOPT_POSTFIELDS => json_encode(['action' => 'syncStudent', 'student' => $student, 'entries' => $entries], JSON_UNESCAPED_UNICODE),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 20,
    CURLOPT_FOLLOWLOCATION => true,
  ]);
  curl_exec($ch);
  curl_close($ch);
}

function bot_line_reply(string $token, string $replyToken, string $text): void {
  if ($token === '' || $replyToken === '') {
    return;
  }
  $ch = curl_init('https://api.line.me/v2/bot/message/reply');
  curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
      'Content-Type: application/json',
      'Authorization: Bearer ' . $token,
    ],
    CURLOPT_POSTFIELDS => json_encode([
      'replyToken' => $replyToken,
      'messages' => [['type' => 'text', 'text' => $text]],
    ], JSON_UNESCAPED_UNICODE),
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 15,
  ]);
  curl_exec($ch);
  curl_close($ch);
}

function bot_verify_line(string $body, string $secret, string $signature): bool {
  if ($secret === '' || $signature === '') {
    return false;
  }
  $expected = base64_encode(hash_hmac('sha256', $body, $secret, true));
  return hash_equals($expected, $signature);
}

function bot_load_ed25519(): void {
  if (function_exists('sodium_crypto_sign_verify_detached')) {
    return;
  }
  $compat = __DIR__ . '/sodium_compat/autoload.php';
  if (is_file($compat)) {
    require_once $compat;
  }
}

function bot_verify_discord(string $body, string $publicKey, string $signature, string $timestamp): bool {
  if ($publicKey === '' || $signature === '' || $timestamp === '') {
    return false;
  }
  $sig = @hex2bin($signature);
  $key = @hex2bin($publicKey);
  if ($sig === false || $key === false || strlen($sig) !== 64 || strlen($key) !== 32) {
    return false;
  }
  bot_load_ed25519();
  if (!function_exists('sodium_crypto_sign_verify_detached')) {
    return false;
  }
  try {
    return sodium_crypto_sign_verify_detached($sig, $timestamp . $body, $key);
  } catch (Throwable $e) {
    return false;
  }
}
